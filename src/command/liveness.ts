// Is the orchestrator alive, which agents have stopped, and which work has been waiting too long.
// The orchestrator writes a small heartbeat file; everything here takes the clock and the process check as arguments,
// so the rules can be tested without a real process or a real clock.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Job } from './queue.ts';

export interface Beat {
  pid: number;
  name: string;
  at: number;
}

export type OrchestratorState = 'alive' | 'stale' | 'dead' | 'missing';

export const BEAT_STALE_MS = 2 * 60_000;
export const WAIT_LIMIT_MS = 60 * 60_000;

export function writeBeat(file: string, beat: Beat) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(beat)}\n`);
  renameSync(tmp, file);
}

/** A missing or damaged heartbeat file reads as no heartbeat. */
export function readBeat(file: string): Beat | null {
  if (!existsSync(file)) return null;
  try {
    const b = JSON.parse(readFileSync(file, 'utf8')) as Partial<Beat>;
    if (typeof b.pid === 'number' && typeof b.at === 'number' && typeof b.name === 'string') return { pid: b.pid, name: b.name, at: b.at };
  } catch {
    // fall through
  }
  return null;
}

/** Signal 0 checks that the process exists without touching it. EPERM means it exists under another user. */
export function pidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Fresh beat: alive. Old beat with a live process: stale (probably hung). Old beat, no process: dead. */
export function orchestratorState(beat: Beat | null, now: number, isAlive: (pid: number) => boolean = pidAlive, staleMs = BEAT_STALE_MS): OrchestratorState {
  if (!beat) return 'missing';
  if (now - beat.at <= staleMs) return 'alive';
  return isAlive(beat.pid) ? 'stale' : 'dead';
}

/** Running jobs whose lease has expired: their agent stopped renewing it. */
export function stalledJobs(jobs: Job[], now: number): Job[] {
  return jobs.filter((j) => j.status === 'running' && j.leaseUntil !== null && j.leaseUntil < now);
}

/** Queued jobs that have waited longer than the limit without anyone claiming them. */
export function waitingTooLong(jobs: Job[], now: number, limitMs = WAIT_LIMIT_MS): Job[] {
  return jobs.filter((j) => j.status === 'queued' && now - j.createdAt > limitMs);
}
