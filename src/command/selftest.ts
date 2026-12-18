// Exercises the command center's own machinery in a scratch folder: the queue, its lease rules, the lock, the beat and
// the build history. It proves the infrastructure works on this machine before anyone relies on it.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { appendBuild, readBuilds, type BuildRecord } from './builds.ts';
import type { Check } from './diagnose.ts';
import { withFileLock, LockError } from './lock.ts';
import { orchestratorState, readBeat, writeBeat, BEAT_STALE_MS } from './liveness.ts';
import { ExecutionQueue } from './queue.ts';

export function selftest(scratch: string): Check[] {
  const checks: [string, () => void][] = [
    ['queue round trip', () => {
      const f = join(scratch, 'rt', 'queue.json');
      const q = new ExecutionQueue(f, () => 1_000);
      const job = q.add('selftest job', { priority: 1 });
      const got = q.claim('selftest');
      if (got?.id !== job.id || got.owner !== 'selftest') throw new Error('claim did not return the job');
      if (q.complete(job.id, 'selftest').status !== 'done') throw new Error('complete did not finish the job');
      if (new ExecutionQueue(f).get(job.id).status !== 'done') throw new Error('the change did not reach the file');
    }],
    ['lease expiry requeues', () => {
      let t = 0;
      const q = new ExecutionQueue(join(scratch, 'lease', 'queue.json'), () => t);
      const job = q.add('expiring', { maxAttempts: 2 });
      q.claim('dead', 1_000);
      t = 2_000;
      if (q.reclaimExpired().length !== 1 || q.get(job.id).status !== 'queued') throw new Error('an expired lease was not requeued');
    }],
    ['lock excludes a second holder', () => {
      const file = join(scratch, 'lock', 'queue.json');
      mkdirSync(join(scratch, 'lock'), { recursive: true });
      let inner = '';
      withFileLock(file, () => {
        try {
          withFileLock(file, () => 'second', { timeoutMs: 20 });
          inner = 'entered';
        } catch (e) {
          inner = e instanceof LockError ? 'refused' : 'other error';
        }
      });
      if (inner !== 'refused') throw new Error(`a second holder was ${inner === 'entered' ? 'let in' : inner}`);
      if (existsSync(`${file}.lock`)) throw new Error('the lock was not released');
    }],
    ['beat is read back and goes stale', () => {
      const f = join(scratch, 'beat', 'orchestrator.json');
      const at = 5_000_000;
      writeBeat(f, { pid: process.pid, name: 'selftest', at });
      const beat = readBeat(f);
      if (beat?.name !== 'selftest') throw new Error('the beat was not read back');
      if (orchestratorState(beat, at + 1, () => true) !== 'alive') throw new Error('a fresh beat did not read as alive');
      if (orchestratorState(beat, at + BEAT_STALE_MS + 1, () => false) !== 'dead') throw new Error('an old beat with no process did not read as dead');
    }],
    ['build history round trip', () => {
      const f = join(scratch, 'builds', 'builds.jsonl');
      const record: BuildRecord = { name: 'selftest', at: 1, durationMs: 2, ok: true, code: 0, timedOut: false, tail: '' };
      appendBuild(f, record);
      if (readBuilds(f).at(-1)?.name !== 'selftest') throw new Error('the build record was not read back');
    }],
    ['damaged queue is refused', () => {
      const f = join(scratch, 'bad', 'queue.json');
      mkdirSync(join(scratch, 'bad'), { recursive: true });
      writeFileSync(f, '{broken');
      try {
        new ExecutionQueue(f);
      } catch {
        return;
      }
      throw new Error('a damaged file was accepted');
    }],
  ];
  const out: Check[] = [];
  for (const [name, run] of checks) {
    try {
      run();
      out.push({ name, ok: true, detail: 'pass' });
    } catch (e) {
      out.push({ name, ok: false, detail: (e as Error).message });
    }
  }
  rmSync(scratch, { recursive: true, force: true });
  return out;
}
