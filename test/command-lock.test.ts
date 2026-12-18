import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { LockError, withFileLock } from '../src/command/lock.ts';
import { ExecutionQueue } from '../src/command/queue.ts';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));
function folder(): string {
  const d = mkdtempSync(join(tmpdir(), 'cmd-lock-'));
  dirs.push(d);
  return d;
}

describe('file lock', () => {
  test('runs the work and removes the lock afterwards, even when the work throws', () => {
    const file = join(folder(), 'queue.json');
    assert.equal(withFileLock(file, () => 7), 7);
    assert.equal(existsSync(`${file}.lock`), false);
    assert.throws(() => withFileLock(file, () => { throw new Error('boom'); }), /boom/);
    assert.equal(existsSync(`${file}.lock`), false);
  });

  test('a lock held by a live process blocks until the timeout, then says who holds it', () => {
    const file = join(folder(), 'queue.json');
    writeFileSync(`${file}.lock`, `4242 ${Date.now()}\n`);
    assert.throws(() => withFileLock(file, () => 'never', { timeoutMs: 30, isAlive: () => true }), (e: unknown) => e instanceof LockError && /pid 4242/.test((e as Error).message));
    assert.equal(existsSync(`${file}.lock`), true, 'a lock that is not ours is left alone');
  });

  test('a lock whose process is gone is broken at once', () => {
    const file = join(folder(), 'queue.json');
    writeFileSync(`${file}.lock`, `4242 ${Date.now()}\n`);
    assert.equal(withFileLock(file, () => 'ran', { timeoutMs: 30, isAlive: () => false }), 'ran');
  });

  test('a lock older than the stale limit is broken even if its process still exists', () => {
    const file = join(folder(), 'queue.json');
    writeFileSync(`${file}.lock`, `4242 ${Date.now() - 60_000}\n`);
    assert.equal(withFileLock(file, () => 'ran', { timeoutMs: 30, staleMs: 1_000, isAlive: () => true }), 'ran');
  });
});

describe('queue with several writers', () => {
  test('two queue objects on one file never lose each other\'s jobs', () => {
    const file = join(folder(), 'queue.json');
    const a = new ExecutionQueue(file);
    const b = new ExecutionQueue(file);
    a.add('from a');
    b.add('from b');
    a.add('from a again');
    const titles = new ExecutionQueue(file).list().map((j) => j.title).sort();
    assert.deepEqual(titles, ['from a', 'from a again', 'from b']);
  });

  test('a claim by one writer is seen by another, so the same job is not handed out twice', () => {
    const file = join(folder(), 'queue.json');
    const a = new ExecutionQueue(file);
    const b = new ExecutionQueue(file);
    a.add('only job');
    const first = a.claim('agent-a');
    assert.ok(first);
    assert.equal(b.claim('agent-b'), null);
  });
});
