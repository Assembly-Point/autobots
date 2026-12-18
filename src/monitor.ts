import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Status, Task } from './types.ts';

/**
 * Liveness and stall detection for the command center. Everything here reads what the runner already
 * records (data/state.json, data/heartbeat.json), so it works when the server is down: that is exactly
 * when you need to know whether the orchestrator is alive. It never calls a model.
 */

export const HEARTBEAT_FILE = 'heartbeat.json';
/** The runner writes its heartbeat at most this often, so an idle loop costs one small write per minute. */
export const HEARTBEAT_EVERY_MS = 60_000;
/** A heartbeat older than this means the runner is not ticking (it ticks every few seconds). */
export const ALIVE_WITHIN_MS = 3 * 60_000;
/** A running task whose last update is older than this has no visible progress. */
export const RUNNING_STALL_MS = 30 * 60_000;
/** A queued task that has waited this long without starting is unfinished, not just waiting its turn. */
export const QUEUED_STALL_MS = 6 * 60 * 60_000;

export interface Heartbeat {
  pid: number;
  /** Epoch ms of the last tick that wrote it. */
  at: number;
  version: string;
}

export interface Liveness {
  alive: boolean;
  /** Milliseconds since the last heartbeat, or undefined when there has never been one. */
  ageMs?: number;
  pid?: number;
  reason: string;
}

export function heartbeatPath(home: string): string {
  return join(home, HEARTBEAT_FILE);
}

/** Writes the heartbeat atomically (temp file, then rename) so a reader never sees a half-written file. */
export function writeHeartbeat(home: string, hb: Heartbeat): void {
  const file = heartbeatPath(home);
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(hb));
  renameSync(tmp, file);
}

/** Reads the heartbeat; a missing or unreadable file is "never written", not an error. */
export function readHeartbeat(home: string): Heartbeat | undefined {
  try {
    const v = JSON.parse(readFileSync(heartbeatPath(home), 'utf8')) as Partial<Heartbeat>;
    if (typeof v.at !== 'number' || typeof v.pid !== 'number') return undefined;
    return { pid: v.pid, at: v.at, version: String(v.version ?? '') };
  } catch {
    return undefined;
  }
}

export function livenessOf(hb: Heartbeat | undefined, now: number, aliveWithinMs = ALIVE_WITHIN_MS): Liveness {
  if (!hb) return { alive: false, reason: 'no heartbeat yet: the runner has never ticked in this data folder' };
  const ageMs = Math.max(0, now - hb.at);
  if (ageMs <= aliveWithinMs) return { alive: true, ageMs, pid: hb.pid, reason: `last tick ${Math.round(ageMs / 1000)} s ago` };
  return { alive: false, ageMs, pid: hb.pid, reason: `no tick for ${Math.round(ageMs / 60_000)} min (pid ${hb.pid}): the runner is stopped or stuck` };
}

export interface Stall {
  id: string;
  title: string;
  status: Status;
  /** Milliseconds since the task was last updated. */
  idleMs: number;
  reason: string;
}

/**
 * Tasks that look stuck: running with no update for a long time, or queued far longer than the queue
 * should take. Blocked and inbox tasks are waiting on a person, so they are reported by `queueSummary`, not here.
 */
export function stalledTasks(
  tasks: Task[],
  now: number,
  limits: { runningMs?: number; queuedMs?: number } = {},
): Stall[] {
  const runningMs = limits.runningMs ?? RUNNING_STALL_MS;
  const queuedMs = limits.queuedMs ?? QUEUED_STALL_MS;
  const out: Stall[] = [];
  for (const t of tasks) {
    const idleMs = Math.max(0, now - t.updated);
    if (t.status === 'running' && idleMs > runningMs) {
      out.push({ id: t.id, title: t.title, status: t.status, idleMs, reason: `running with no update for ${Math.round(idleMs / 60_000)} min${t.phase ? ` (last phase: ${t.phase})` : ''}` });
    } else if (t.status === 'queued' && idleMs > queuedMs && (t.retryAt ?? 0) <= now) {
      out.push({ id: t.id, title: t.title, status: t.status, idleMs, reason: `queued for ${Math.round(idleMs / 3_600_000)} h and not started` });
    }
  }
  return out.sort((a, b) => b.idleMs - a.idleMs);
}

export interface QueueSummary {
  counts: Record<Status, number>;
  /** Blocked tasks: waiting on a person or on a fix. */
  blocked: { id: string; title: string }[];
  /** Tasks a model or engine is currently retrying after an interruption or limit. */
  waitingRetry: number;
}

export function queueSummary(tasks: Task[], now: number): QueueSummary {
  const counts: Record<Status, number> = { inbox: 0, queued: 0, running: 0, delivered: 0, blocked: 0, cancelled: 0 };
  const blocked: { id: string; title: string }[] = [];
  let waitingRetry = 0;
  for (const t of tasks) {
    counts[t.status]++;
    if (t.status === 'blocked') blocked.push({ id: t.id, title: t.title });
    if (t.status === 'queued' && t.retryAt && t.retryAt > now) waitingRetry++;
  }
  return { counts, blocked, waitingRetry };
}

/** Runs a status snapshot: the one function the `monitor` command prints and the tests pin down. */
export function monitorReport(input: { tasks: Task[]; heartbeat?: Heartbeat; now: number; paused?: boolean }) {
  return {
    liveness: livenessOf(input.heartbeat, input.now),
    paused: input.paused ?? false,
    queue: queueSummary(input.tasks, input.now),
    stalled: stalledTasks(input.tasks, input.now),
  };
}
