import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { ExecutionQueue } from '../src/command/queue.ts';
import { QUEUE_RUNNER_ENV, queueRunnerOn, takeNextJob } from '../src/queue-intake.ts';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));
function queueFile(): ExecutionQueue {
  const d = mkdtempSync(join(tmpdir(), 'queue-intake-'));
  dirs.push(d);
  return new ExecutionQueue(join(d, 'queue.json'));
}

describe('queue runner intake', () => {
  test('is off unless AUTOBOTS_QUEUE_RUNNER is exactly 1', () => {
    assert.equal(queueRunnerOn({}), false);
    assert.equal(queueRunnerOn({ [QUEUE_RUNNER_ENV]: 'true' }), false);
    assert.equal(queueRunnerOn({ [QUEUE_RUNNER_ENV]: '1' }), true);
  });

  test('a job for an inbox task queues that task and completes the job', () => {
    const q = queueFile();
    const job = q.add('start the login fix', { taskId: 'task-a' });
    assert.equal(job.taskId, 'task-a');
    const queued: string[] = [];
    const r = takeNextJob(q, (id) => (id === 'task-a' ? { id, status: 'inbox' } : undefined), (id) => queued.push(id));
    assert.equal(r?.outcome, 'queued');
    assert.deepEqual(queued, ['task-a']);
    assert.equal(q.get(job.id).status, 'done');
  });

  test('a task already past the inbox is not queued again', () => {
    const q = queueFile();
    const job = q.add('x', { taskId: 'task-b' });
    const queued: string[] = [];
    const r = takeNextJob(q, () => ({ id: 'task-b', status: 'running' }), (id) => queued.push(id));
    assert.equal(r?.outcome, 'already');
    assert.deepEqual(queued, []);
    assert.equal(q.get(job.id).status, 'done');
  });

  test('a job with no task id, or an unknown task, fails with the reason', () => {
    const q = queueFile();
    const bare = q.add('no task', { maxAttempts: 1 });
    const r1 = takeNextJob(q, () => undefined, () => assert.fail('must not queue'));
    assert.equal(r1?.job.id, bare.id);
    assert.equal(r1?.outcome, 'failed');
    assert.equal(q.get(bare.id).status, 'cancelled');
    assert.match(r1?.note ?? '', /no task id/);
    q.add('ghost', { taskId: 'task-zzz' });
    const r2 = takeNextJob(q, () => undefined, () => assert.fail('must not queue'));
    assert.equal(r2?.outcome, 'failed');
    assert.match(r2?.note ?? '', /no task with id task-zzz/);
  });

  test('a cancelled or blocked task fails the job instead of being started', () => {
    const q = queueFile();
    q.add('stopped', { taskId: 'task-c', maxAttempts: 1 });
    const r = takeNextJob(q, () => ({ id: 'task-c', status: 'cancelled' }), () => assert.fail('must not queue'));
    assert.equal(r?.outcome, 'failed');
    assert.equal(r?.job.status, 'cancelled');
  });

  test('an empty queue takes nothing', () => {
    assert.equal(takeNextJob(queueFile(), () => undefined, () => assert.fail('must not queue')), null);
  });
});
