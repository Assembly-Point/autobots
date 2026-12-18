import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describeStatus, orchestratorLiveness, queueCounts, stalledTasks, STALL_MS } from '../src/command-center.ts';
import type { Task } from '../src/types.ts';

const NOW = 10_000_000;
const task = (over: Partial<Task>): Task =>
  ({ id: 't1', repo: 'alpha', title: 'Fix the thing', status: 'running', updated: NOW, attempts: [], ...over }) as Task;

describe('orchestratorLiveness', () => {
  it('is down when nothing answers, whatever the tick says', () => {
    assert.equal(orchestratorLiveness({ reachable: false, tickAt: NOW, now: NOW }).state, 'down');
  });

  it('is alive while the last tick is recent', () => {
    const r = orchestratorLiveness({ reachable: true, tickAt: NOW - 5_000, now: NOW });
    assert.equal(r.state, 'alive');
    assert.equal(r.sinceTickMs, 5_000);
  });

  it('is stale once the last tick is older than the limit', () => {
    assert.equal(orchestratorLiveness({ reachable: true, tickAt: NOW - 3 * 60_000, now: NOW }).state, 'stale');
  });

  it('uses the start time until the first tick, so a fresh server is not stale', () => {
    assert.equal(orchestratorLiveness({ reachable: true, startedAt: NOW - 1_000, now: NOW }).state, 'alive');
  });
});

describe('stalledTasks', () => {
  it('flags a running task that has not changed for longer than the threshold', () => {
    const s = stalledTasks([task({ id: 'old', updated: NOW - STALL_MS - 1 })], NOW);
    assert.deepEqual(s.map((x) => x.id), ['old']);
    assert.equal(s[0]!.idleMs, STALL_MS + 1);
  });

  it('ignores a running task that changed recently', () => {
    assert.deepEqual(stalledTasks([task({ updated: NOW - 60_000 })], NOW), []);
  });

  it('ignores queued and blocked tasks, however old they are', () => {
    const old = NOW - 10 * STALL_MS;
    assert.deepEqual(stalledTasks([task({ status: 'queued', updated: old }), task({ id: 'b', status: 'blocked', updated: old })], NOW), []);
  });

  it('lists the longest idle first', () => {
    const s = stalledTasks([task({ id: 'a', updated: NOW - STALL_MS - 5 }), task({ id: 'b', updated: NOW - 3 * STALL_MS })], NOW);
    assert.deepEqual(s.map((x) => x.id), ['b', 'a']);
  });
});

describe('queueCounts', () => {
  it('counts every status, including zeros', () => {
    const c = queueCounts([task({ status: 'running' }), task({ status: 'queued' }), task({ status: 'queued' })]);
    assert.equal(c.running, 1);
    assert.equal(c.queued, 2);
    assert.equal(c.delivered, 0);
  });
});

describe('describeStatus', () => {
  it('says the orchestrator is down and names the port', () => {
    const lines = describeStatus({ liveness: { state: 'down' }, port: 4790, tasks: [], now: NOW });
    assert.match(lines[0]!, /down.*4790/);
  });

  it('reports no stalls when every running task is fresh', () => {
    const lines = describeStatus({ liveness: { state: 'alive', sinceTickMs: 2_000 }, port: 4790, tasks: [task({})], now: NOW });
    assert.ok(lines.includes('Stalled: none'));
    assert.match(lines[1]!, /1 running/);
  });

  it('lists each stalled task with its repo, idle time and phase', () => {
    const lines = describeStatus({
      liveness: { state: 'alive', sinceTickMs: 1_000 },
      port: 4790,
      tasks: [task({ id: 'x', repo: 'beta', phase: 'engine', updated: NOW - 45 * 60_000 })],
      now: NOW,
    });
    assert.ok(lines.includes('Stalled: 1'));
    assert.ok(lines.some((l) => l.includes('x') && l.includes('beta') && l.includes('45 min') && l.includes('[engine]')));
  });
});
