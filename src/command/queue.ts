// A persistent execution queue for agent work. Jobs survive restarts because every change is written to one JSON file.
// An agent claims a job for a lease; it renews the lease with heartbeats while it works. A job whose lease runs out
// without a heartbeat is stalled: it goes back to the queue, or to failed once it has used its attempts.
// Several processes may use the same file: every change re-reads it under a lock, so no update is lost.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { withFileLock, type LockOptions } from './lock.ts';

export const JOB_STATUSES = ['queued', 'running', 'done', 'failed', 'cancelled'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export type Priority = 1 | 2 | 3;

export interface Job {
  id: string;
  title: string;
  priority: Priority;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  createdAt: number;
  updatedAt: number;
  owner: string | null;
  leaseUntil: number | null;
  error: string | null;
  /** The autobots task this job starts when the queue runner takes it; null for a job done by hand. */
  taskId: string | null;
}

export const DEFAULT_LEASE_MS = 10 * 60_000;

export class QueueError extends Error {}

export class ExecutionQueue {
  private readonly file: string;
  private readonly now: () => number;
  private readonly lock: LockOptions;
  private jobs: Job[];

  constructor(file: string, now: () => number = Date.now, lock: LockOptions = {}) {
    this.file = file;
    this.now = now;
    // The lock keeps real time: a test clock must not make a live lock look stale.
    this.lock = lock;
    this.jobs = load(file);
  }

  list(status?: JobStatus): Job[] {
    this.refresh();
    const all = status ? this.jobs.filter((j) => j.status === status) : this.jobs.slice();
    return all.sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt);
  }

  get(id: string): Job {
    this.refresh();
    return this.find(id);
  }

  add(title: string, o: { priority?: Priority; maxAttempts?: number; taskId?: string } = {}): Job {
    const clean = title.trim();
    if (!clean) throw new QueueError('a job needs a title');
    return this.mutate(() => {
      const t = this.now();
      const job: Job = {
        id: `job-${randomBytes(4).toString('hex')}`,
        title: clean,
        priority: o.priority ?? 2,
        status: 'queued',
        attempts: 0,
        maxAttempts: Math.max(1, o.maxAttempts ?? 3),
        createdAt: t,
        updatedAt: t,
        owner: null,
        leaseUntil: null,
        error: null,
        taskId: o.taskId?.trim() || null,
      };
      this.jobs.push(job);
      return job;
    });
  }

  /** Gives the most urgent queued job to `owner`. Expired leases are reclaimed first, so a dead agent never blocks work. */
  claim(owner: string, leaseMs = DEFAULT_LEASE_MS): Job | null {
    requireOwner(owner);
    return this.mutate(() => {
      this.reclaimLocked();
      const next = this.pickQueued();
      if (!next) return null;
      const t = this.now();
      Object.assign(next, { status: 'running', owner, attempts: next.attempts + 1, leaseUntil: t + leaseMs, updatedAt: t, error: null });
      return next;
    });
  }

  heartbeat(id: string, owner: string, leaseMs = DEFAULT_LEASE_MS): Job {
    return this.mutate(() => {
      const job = this.owned(id, owner);
      const t = this.now();
      Object.assign(job, { leaseUntil: t + leaseMs, updatedAt: t });
      return job;
    });
  }

  complete(id: string, owner: string): Job {
    return this.mutate(() => {
      const job = this.owned(id, owner);
      Object.assign(job, { status: 'done', owner: null, leaseUntil: null, updatedAt: this.now() });
      return job;
    });
  }

  /** A failed job goes back to the queue while it has attempts left, otherwise it stays failed with the reason. */
  fail(id: string, owner: string, error: string): Job {
    return this.mutate(() => {
      const job = this.owned(id, owner);
      this.release(job, error || 'failed without a reason');
      return job;
    });
  }

  cancel(id: string): Job {
    return this.mutate(() => {
      const job = this.find(id);
      if (job.status === 'done' || job.status === 'cancelled') throw new QueueError(`job ${id} is already ${job.status}`);
      Object.assign(job, { status: 'cancelled', owner: null, leaseUntil: null, updatedAt: this.now() });
      return job;
    });
  }

  /** Puts a failed or cancelled job back in the queue with a fresh attempt budget. */
  retry(id: string): Job {
    return this.mutate(() => {
      const job = this.find(id);
      if (job.status !== 'failed' && job.status !== 'cancelled') throw new QueueError(`job ${id} is ${job.status}, not failed or cancelled`);
      Object.assign(job, { status: 'queued', attempts: 0, error: null, updatedAt: this.now() });
      return job;
    });
  }

  /** Finds running jobs whose lease ran out and requeues them (or fails them when out of attempts). Returns those jobs. */
  reclaimExpired(): Job[] {
    return this.mutate(() => this.reclaimLocked());
  }

  private reclaimLocked(): Job[] {
    const t = this.now();
    const stalled = this.jobs.filter((j) => j.status === 'running' && j.leaseUntil !== null && j.leaseUntil < t);
    for (const job of stalled) this.release(job, `lease expired (owner ${job.owner ?? 'unknown'} stopped renewing it)`);
    return stalled;
  }

  private pickQueued(): Job | undefined {
    return this.jobs
      .filter((j) => j.status === 'queued')
      .sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt)[0];
  }

  private release(job: Job, reason: string) {
    const out = job.attempts >= job.maxAttempts;
    Object.assign(job, {
      status: out ? 'failed' : 'queued',
      owner: null,
      leaseUntil: null,
      error: reason,
      updatedAt: this.now(),
    });
  }

  private find(id: string): Job {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) throw new QueueError(`no job ${id}`);
    return job;
  }

  private owned(id: string, owner: string): Job {
    requireOwner(owner);
    const job = this.find(id);
    if (job.status !== 'running' || job.owner !== owner) {
      throw new QueueError(`job ${id} is not running for ${owner} (it is ${job.status}${job.owner ? `, owner ${job.owner}` : ''})`);
    }
    return job;
  }

  private refresh() {
    this.jobs = load(this.file);
  }

  /** Under the lock: re-read the file, apply the change, write it back. A throw leaves the file as it was. */
  private mutate<T>(change: () => T): T {
    return withFileLock(this.file, () => {
      this.refresh();
      const result = change();
      this.save();
      return result;
    }, this.lock);
  }

  private save() {
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, `${JSON.stringify({ version: 1, jobs: this.jobs }, null, 2)}\n`);
    renameSync(tmp, this.file);
  }
}

function requireOwner(owner: string) {
  if (!owner.trim()) throw new QueueError('an owner name is required');
}

function load(file: string): Job[] {
  if (!existsSync(file)) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    // Refuse rather than overwrite: a damaged queue file may still hold the only copy of the jobs.
    throw new QueueError(`${file} is not valid JSON (${(e as Error).message}); fix or move it before using the queue`);
  }
  const jobs = (parsed as { jobs?: unknown }).jobs;
  if (!Array.isArray(jobs)) throw new QueueError(`${file} has no jobs list`);
  return jobs as Job[];
}
