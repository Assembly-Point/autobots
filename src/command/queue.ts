// A persistent execution queue for agent work. Jobs survive restarts because every change is written to one JSON file.
// An agent claims a job for a lease; it renews the lease with heartbeats while it works. A job whose lease runs out
// without a heartbeat is stalled: it goes back to the queue, or to failed once it has used its attempts.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes } from 'node:crypto';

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
}

export const DEFAULT_LEASE_MS = 10 * 60_000;

export class QueueError extends Error {}

export class ExecutionQueue {
  private readonly file: string;
  private readonly now: () => number;
  private jobs: Job[];

  constructor(file: string, now: () => number = Date.now) {
    this.file = file;
    this.now = now;
    this.jobs = load(file);
  }

  list(status?: JobStatus): Job[] {
    const all = status ? this.jobs.filter((j) => j.status === status) : this.jobs.slice();
    return all.sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt);
  }

  get(id: string): Job {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) throw new QueueError(`no job ${id}`);
    return job;
  }

  add(title: string, o: { priority?: Priority; maxAttempts?: number } = {}): Job {
    const clean = title.trim();
    if (!clean) throw new QueueError('a job needs a title');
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
    };
    this.jobs.push(job);
    this.save();
    return job;
  }

  /** Gives the most urgent queued job to `owner`. Expired leases are reclaimed first, so a dead agent never blocks work. */
  claim(owner: string, leaseMs = DEFAULT_LEASE_MS): Job | null {
    requireOwner(owner);
    this.reclaimExpired();
    const next = this.list('queued')[0];
    if (!next) return null;
    const t = this.now();
    Object.assign(next, { status: 'running', owner, attempts: next.attempts + 1, leaseUntil: t + leaseMs, updatedAt: t, error: null });
    this.save();
    return next;
  }

  heartbeat(id: string, owner: string, leaseMs = DEFAULT_LEASE_MS): Job {
    const job = this.owned(id, owner);
    const t = this.now();
    Object.assign(job, { leaseUntil: t + leaseMs, updatedAt: t });
    this.save();
    return job;
  }

  complete(id: string, owner: string): Job {
    const job = this.owned(id, owner);
    Object.assign(job, { status: 'done', owner: null, leaseUntil: null, updatedAt: this.now() });
    this.save();
    return job;
  }

  /** A failed job goes back to the queue while it has attempts left, otherwise it stays failed with the reason. */
  fail(id: string, owner: string, error: string): Job {
    const job = this.owned(id, owner);
    this.release(job, error || 'failed without a reason');
    this.save();
    return job;
  }

  cancel(id: string): Job {
    const job = this.get(id);
    if (job.status === 'done' || job.status === 'cancelled') throw new QueueError(`job ${id} is already ${job.status}`);
    Object.assign(job, { status: 'cancelled', owner: null, leaseUntil: null, updatedAt: this.now() });
    this.save();
    return job;
  }

  /** Puts a failed or cancelled job back in the queue with a fresh attempt budget. */
  retry(id: string): Job {
    const job = this.get(id);
    if (job.status !== 'failed' && job.status !== 'cancelled') throw new QueueError(`job ${id} is ${job.status}, not failed or cancelled`);
    Object.assign(job, { status: 'queued', attempts: 0, error: null, updatedAt: this.now() });
    this.save();
    return job;
  }

  /** Finds running jobs whose lease ran out and requeues them (or fails them when out of attempts). Returns those jobs. */
  reclaimExpired(): Job[] {
    const t = this.now();
    const stalled = this.jobs.filter((j) => j.status === 'running' && j.leaseUntil !== null && j.leaseUntil < t);
    for (const job of stalled) this.release(job, `lease expired (owner ${job.owner ?? 'unknown'} stopped renewing it)`);
    if (stalled.length) this.save();
    return stalled;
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

  private owned(id: string, owner: string): Job {
    requireOwner(owner);
    const job = this.get(id);
    if (job.status !== 'running' || job.owner !== owner) {
      throw new QueueError(`job ${id} is not running for ${owner} (it is ${job.status}${job.owner ? `, owner ${job.owner}` : ''})`);
    }
    return job;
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
