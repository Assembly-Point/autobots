// A lock file so two processes never interleave a read and a write of the same queue file.
// The lock is a file created exclusively; it records the owner's pid and time. A lock whose owner is gone, or that is
// older than the stale limit, is broken, so a crashed process cannot block the queue for ever.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeSync } from 'node:fs';
import { dirname } from 'node:path';
import { pidAlive } from './liveness.ts';

export const LOCK_STALE_MS = 10_000;
export const LOCK_WAIT_MS = 5_000;

export class LockError extends Error {}

export interface LockOptions {
  timeoutMs?: number;
  staleMs?: number;
  now?: () => number;
  isAlive?: (pid: number) => boolean;
  pid?: number;
}

function sleepMs(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function readOwner(lock: string): { pid: number; at: number } | null {
  try {
    const [pid, at] = readFileSync(lock, 'utf8').trim().split(/\s+/).map(Number);
    if (Number.isFinite(pid) && Number.isFinite(at)) return { pid: pid!, at: at! };
  } catch {
    // The lock was released between the check and the read.
  }
  return null;
}

/** Runs `fn` while holding `file.lock`. Never nest calls with the same file: the lock is not reentrant. */
export function withFileLock<T>(file: string, fn: () => T, o: LockOptions = {}): T {
  const lock = `${file}.lock`;
  const timeoutMs = o.timeoutMs ?? LOCK_WAIT_MS;
  const staleMs = o.staleMs ?? LOCK_STALE_MS;
  const now = o.now ?? Date.now;
  const isAlive = o.isAlive ?? pidAlive;
  const pid = o.pid ?? process.pid;
  mkdirSync(dirname(lock), { recursive: true });
  const deadline = now() + timeoutMs;
  for (;;) {
    try {
      const fd = openSync(lock, 'wx');
      try {
        writeSync(fd, `${pid} ${now()}\n`);
      } finally {
        closeSync(fd);
      }
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      const owner = readOwner(lock);
      if (!existsSync(lock)) continue;
      // A lock with no readable owner is still being written, unless it has sat there longer than the stale limit.
      const unreadableOld = owner === null && now() - statSync(lock).mtimeMs > staleMs;
      const stale = owner !== null && (now() - owner.at > staleMs || !isAlive(owner.pid));
      if (unreadableOld || stale) {
        rmSync(lock, { force: true });
        continue;
      }
      if (now() >= deadline) throw new LockError(`${file} is locked by pid ${owner?.pid ?? 'unknown'}; try again in a moment`);
      sleepMs(25);
    }
  }
  try {
    return fn();
  } finally {
    rmSync(lock, { force: true });
  }
}
