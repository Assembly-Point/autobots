import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { ALIVE_WITHIN_MS, livenessOf, monitorReport, queueSummary, readHeartbeat, stalledTasks, writeHeartbeat } from '../src/monitor.ts';
import type { Task } from '../src/types.ts';

const NOW = Date.parse('2026-12-18T06:00:00.000Z');
const MIN = 60_000;

function task(over: Partial<Task>): Task {
  return { id: 't1', key: 'k', repo: 'r', title: 'A task', prompt: '', priority: 2, source: 'manual', status: 'queued', attempts: [], created: NOW, updated: NOW, blockedCount: 0, ...over } as Task;
}

describe('liveness', () => {
  it('is dead with no heartbeat and says the runner never ticked', () => {
    const l = livenessOf(undefined, NOW);
    assert.equal(l.alive, false);
    assert.match(l.reason, /never ticked/);
  });

  it('is alive while the last tick is recent and dead once it is older than the window', () => {
    const hb = { pid: 42, at: NOW - MIN, version: '1' };
    assert.equal(livenessOf(hb, NOW).alive, true);
    assert.equal(livenessOf({ ...hb, at: NOW - ALIVE_WITHIN_MS - MIN }, NOW).alive, false);
  });
});

describe('stalled tasks', () => {
  it('flags a running task with no update for longer than the limit, with its last phase', () => {
    const t = task({ id: 'run', status: 'running', phase: 'running checks', updated: NOW - 45 * MIN });
    const found = stalledTasks([t], NOW);
    assert.equal(found.length, 1);
    assert.equal(found[0]?.id, 'run');
    assert.match(found[0]?.reason ?? "", /running checks/);
  });

  it('does not flag a recently updated running task', () => {
    assert.equal(stalledTasks([task({ status: 'running', updated: NOW - 2 * MIN })], NOW).length, 0);
  });

  it('flags a queued task that has waited for hours, but not one held back by a retry time', () => {
    const old = task({ id: 'old', status: 'queued', updated: NOW - 7 * 60 * MIN });
    const retrying = task({ id: 'retry', status: 'queued', updated: NOW - 7 * 60 * MIN, retryAt: NOW + MIN });
    assert.deepEqual(stalledTasks([old, retrying], NOW).map((s) => s.id), ['old']);
  });

  it('never flags blocked or delivered tasks, which wait on a person or are finished', () => {
    const tasks = [task({ status: 'blocked', updated: NOW - 999 * MIN }), task({ status: 'delivered', updated: NOW - 999 * MIN })];
    assert.equal(stalledTasks(tasks, NOW).length, 0);
  });

  it('sorts the most idle first', () => {
    const tasks = [task({ id: 'a', status: 'running', updated: NOW - 40 * MIN }), task({ id: 'b', status: 'running', updated: NOW - 90 * MIN })];
    assert.deepEqual(stalledTasks(tasks, NOW).map((s) => s.id), ['b', 'a']);
  });
});

describe('queue summary and report', () => {
  it('counts every status and lists blocked tasks and tasks waiting to retry', () => {
    const tasks = [
      task({ id: 'q', status: 'queued' }),
      task({ id: 'b', status: 'blocked', title: 'Needs a key' }),
      task({ id: 'w', status: 'queued', retryAt: NOW + MIN }),
      task({ id: 'd', status: 'delivered' }),
    ];
    const s = queueSummary(tasks, NOW);
    assert.equal(s.counts.queued, 2);
    assert.equal(s.counts.delivered, 1);
    assert.deepEqual(s.blocked, [{ id: 'b', title: 'Needs a key' }]);
    assert.equal(s.waitingRetry, 1);
  });

  it('combines liveness, queue and stalls, and a dead runner is reported with its tasks still queued', () => {
    const r = monitorReport({ tasks: [task({ status: 'queued' })], now: NOW, heartbeat: { pid: 1, at: NOW - 3_600_000, version: '1' } });
    assert.equal(r.liveness.alive, false);
    assert.equal(r.queue.counts.queued, 1);
    assert.deepEqual(r.stalled, []);
  });
});

describe('heartbeat file', () => {
  it('round-trips through the data folder and treats a missing or broken file as never written', () => {
    const home = mkdtempSync(join(tmpdir(), 'monitor-'));
    try {
      assert.equal(readHeartbeat(home), undefined);
      writeHeartbeat(home, { pid: 7, at: NOW, version: '0.1.1' });
      assert.deepEqual(readHeartbeat(home), { pid: 7, at: NOW, version: '0.1.1' });
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });
});
