import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { ExecutionQueue, QueueError } from '../src/command/queue.ts';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));
function fileIn(): string {
  const d = mkdtempSync(join(tmpdir(), 'cmd-queue-'));
  dirs.push(d);
  return join(d, 'queue.json');
}

describe('execution queue', () => {
  test('claims the most urgent job first, then the oldest', () => {
    let t = 1_000;
    const q = new ExecutionQueue(fileIn(), () => t);
    const low = q.add('low task', { priority: 3 });
    t += 1;
    const old = q.add('normal, older');
    t += 1;
    const high = q.add('urgent', { priority: 1 });
    t += 1;
    q.add('normal, newer');
    assert.equal(q.claim('a')?.id, high.id);
    assert.equal(q.claim('a')?.id, old.id);
    assert.equal(q.claim('b')?.title, 'normal, newer');
    assert.equal(q.claim('b')?.id, low.id);
    assert.equal(q.claim('b'), null);
  });

  test('a claimed job is owned, leased and counted as an attempt', () => {
    let t = 0;
    const q = new ExecutionQueue(fileIn(), () => t);
    q.add('build the thing');
    const job = q.claim('agent-1', 60_000)!;
    assert.equal(job.status, 'running');
    assert.equal(job.owner, 'agent-1');
    assert.equal(job.attempts, 1);
    assert.equal(job.leaseUntil, 60_000);
  });

  test('a job whose lease ran out is requeued by the next claim, and the attempts run out after maxAttempts', () => {
    let t = 0;
    const q = new ExecutionQueue(fileIn(), () => t);
    const job = q.add('flaky', { maxAttempts: 2 });
    q.claim('dead-agent', 1_000);
    t = 5_000;
    const again = q.claim('live-agent', 1_000)!;
    assert.equal(again.id, job.id);
    assert.equal(again.owner, 'live-agent');
    assert.equal(again.attempts, 2);
    t = 9_000;
    assert.equal(q.reclaimExpired().length, 1);
    assert.equal(q.get(job.id).status, 'failed', 'out of attempts: it stays failed, with the reason');
    assert.match(q.get(job.id).error ?? '', /lease expired/);
  });

  test('heartbeats extend the lease so a working agent is not reclaimed', () => {
    let t = 0;
    const q = new ExecutionQueue(fileIn(), () => t);
    const job = q.add('long one');
    q.claim('agent', 1_000);
    t = 900;
    q.heartbeat(job.id, 'agent', 1_000);
    t = 1_500;
    assert.deepEqual(q.reclaimExpired(), []);
    assert.equal(q.get(job.id).status, 'running');
  });

  test('only the owner can heartbeat, finish or fail a job', () => {
    const q = new ExecutionQueue(fileIn(), () => 0);
    const job = q.add('mine');
    q.claim('alice');
    assert.throws(() => q.complete(job.id, 'bob'), QueueError);
    assert.throws(() => q.heartbeat(job.id, 'bob'), QueueError);
    assert.throws(() => q.fail(job.id, 'bob', 'nope'), QueueError);
    assert.equal(q.complete(job.id, 'alice').status, 'done');
    assert.throws(() => q.complete(job.id, 'alice'), QueueError, 'a finished job cannot be finished again');
  });

  test('a failed job goes back to the queue while attempts remain, and retry gives a fresh budget', () => {
    const q = new ExecutionQueue(fileIn(), () => 0);
    const job = q.add('try me', { maxAttempts: 1 });
    q.claim('a');
    const failed = q.fail(job.id, 'a', 'tests red');
    assert.equal(failed.status, 'failed');
    assert.equal(failed.error, 'tests red');
    const back = q.retry(job.id);
    assert.deepEqual([back.status, back.attempts, back.error], ['queued', 0, null]);
    assert.throws(() => q.retry(job.id), QueueError, 'a queued job cannot be retried');
  });

  test('cancel stops a queued job and cannot touch a finished one', () => {
    const q = new ExecutionQueue(fileIn(), () => 0);
    const job = q.add('not needed');
    assert.equal(q.cancel(job.id).status, 'cancelled');
    assert.equal(q.claim('a'), null);
    const done = q.add('done already');
    q.claim('a');
    q.complete(q.list('running')[0]!.id, 'a');
    assert.throws(() => q.cancel(done.id), QueueError);
  });

  test('the queue survives a restart: a new instance reads what the last one saved', () => {
    const file = fileIn();
    const first = new ExecutionQueue(file, () => 42);
    const job = first.add('persist me', { priority: 1 });
    first.claim('agent');
    const second = new ExecutionQueue(file, () => 43);
    const seen = second.get(job.id);
    assert.deepEqual([seen.title, seen.priority, seen.status, seen.owner], ['persist me', 1, 'running', 'agent']);
  });

  test('a damaged queue file is refused, never overwritten', () => {
    const file = fileIn();
    writeFileSync(file, '{ not json');
    assert.throws(() => new ExecutionQueue(file), /not valid JSON/);
    assert.equal(readFileSync(file, 'utf8'), '{ not json');
  });

  test('empty titles and owners are refused', () => {
    const q = new ExecutionQueue(fileIn(), () => 0);
    assert.throws(() => q.add('   '), QueueError);
    q.add('x');
    assert.throws(() => q.claim(' '), QueueError);
  });
});
