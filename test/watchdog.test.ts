import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Attempt } from '../src/types.ts';
import { MIN, NOW, task } from './cc-fixtures.ts';
import { ago, diagnose, findingKey, stuckTasks, type WatchInput } from '../src/watchdog.ts';

const live = (p: Partial<WatchInput>): WatchInput => ({ now: NOW, tasks: [], paused: false, serverUp: true, tickAt: NOW - 3000, pollMs: 5000, ...p });
const kinds = (w: WatchInput) => diagnose(w).map((f) => `${f.level}:${f.kind}${f.task ? `:${f.task}` : ''}`);

describe('watchdog', () => {
  it('is quiet when everything is fine', () => {
    assert.deepEqual(diagnose(live({ tasks: [task({ id: 'q1' })] })), []);
  });

  it('says the orchestrator is down, and that running tasks were cut short', () => {
    const running = task({ id: 'r1', status: 'running', attempts: [{ n: 1, engine: 'claude', startedAt: NOW - 5 * MIN }] });
    assert.deepEqual(kinds(live({ serverUp: false, tickAt: null, tasks: [running] })), ['crit:orchestrator-down', 'warn:interrupted:r1']);
  });

  it('flags a scheduler that stopped ticking, but not a paused one', () => {
    assert.deepEqual(kinds(live({ tickAt: NOW - 10 * MIN })), ['crit:loop-stalled']);
    assert.deepEqual(kinds(live({ tickAt: NOW - 60_000 })), []);
    assert.deepEqual(kinds(live({ tickAt: NOW - 10 * MIN, paused: true })), ['info:paused']);
  });

  it('finds a stalled attempt, and gives a stage that is usually slow more time', () => {
    const a: Attempt = { n: 1, engine: 'codex', startedAt: NOW - 50 * MIN, steps: [{ key: 'engine:codex', label: 'Codex works', state: 'running', startedAt: NOW - 30 * MIN }] };
    const t = task({ id: 's1', status: 'running', updated: NOW - 30 * MIN, attempts: [a] });
    assert.deepEqual(kinds(live({ tasks: [t] })), ['warn:stalled:s1']);
    assert.deepEqual(kinds(live({ tasks: [{ ...t, updated: NOW - 70 * MIN, attempts: [{ ...a, steps: [{ ...a.steps![0]!, startedAt: NOW - 70 * MIN }] }] }] })), ['crit:stalled:s1']);
    // codex usually takes 25 minutes here: 30 quiet minutes is normal.
    assert.deepEqual(kinds(live({ tasks: [t], timing: { 'engine:codex': { avgMs: 25 * MIN, n: 8 } } })), []);
  });

  it('flags a running task with no attempt in progress', () => {
    const t = task({ id: 'x', status: 'running', attempts: [{ n: 1, engine: 'claude', startedAt: NOW - 9 * MIN, endedAt: NOW - 8 * MIN, outcome: 'delivered' }] });
    assert.deepEqual(kinds(live({ tasks: [t] })), ['warn:running-no-attempt:x']);
  });

  it('says when no engine can take the queue, and when only one is out', () => {
    const q = [task({ id: 'q' })];
    const out = { name: 'claude', ready: false, reason: 'usage limit', holdUntil: NOW + 30 * MIN, inOrder: true };
    const f = diagnose(live({ tasks: q, engines: [out] }));
    assert.equal(f[0]!.kind, 'no-engine');
    assert.match(f[0]!.text, /claude: usage limit.*First back in 30 min/);
    assert.deepEqual(kinds(live({ tasks: q, engines: [out, { ...out, name: 'codex', ready: true, reason: null, holdUntil: null }] })), ['info:engine-out']);
  });

  it('lists blocked tasks, long waits, failing CI and failed deploys, worst first', () => {
    const tasks = [
      task({ id: 'b', status: 'blocked', note: 'tests fail' }),
      task({ id: 'auto', status: 'blocked', retryAt: NOW + 10 * MIN }),
      task({ id: 'old', updated: NOW - 8 * 60 * MIN }),
      task({ id: 'ci', source: 'ci', status: 'blocked', repo: 'api' }),
      task({ id: 'd', status: 'delivered', deploy: { state: 'failed', commit: 'abc', queuedAt: NOW, reason: 'health check 502' } }),
    ];
    assert.deepEqual(kinds(live({ tasks })), ['crit:ci-failing:ci', 'crit:deploy-failed:d', 'warn:queued-long:old', 'warn:blocked:b', 'warn:blocked:ci', 'info:blocked-retrying:auto']);
  });

  it('tells the dashboard which tasks look alive but are not moving, and for how long', () => {
    const a: Attempt = { n: 1, engine: 'codex', startedAt: NOW - 50 * MIN, steps: [{ key: 'engine:codex', label: 'Codex works', state: 'running', startedAt: NOW - 30 * MIN }] };
    const tasks = [
      task({ id: 's1', status: 'running', updated: NOW - 30 * MIN, attempts: [a] }),
      task({ id: 'old', updated: NOW - 8 * 60 * MIN }),
      task({ id: 'b', status: 'blocked', note: 'tests fail' }),
      task({ id: 'fresh' }),
    ];
    assert.deepEqual(stuckTasks(diagnose(live({ tasks }))), { s1: { kind: 'stalled', for: 30 * MIN }, old: { kind: 'queued-long', for: 8 * 60 * MIN } });
  });

  it('counts the inbox once, as a warning when it has been ignored for days', () => {
    const one = diagnose(live({ tasks: [task({ id: 'i', status: 'inbox', created: NOW - 4 * 24 * 60 * MIN })] }));
    assert.equal(one.length, 1);
    assert.equal(one[0]!.level, 'warn');
    assert.match(one[0]!.text, /1 task waits in the inbox.*4 days/);
  });

  it('flags a pull request left unmerged for days', () => {
    const t = task({ id: 'p', status: 'delivered', attempts: [{ n: 1, engine: 'claude', startedAt: NOW - 4 * 24 * 60 * MIN, endedAt: NOW - 3 * 24 * 60 * MIN, outcome: 'delivered', delivered: 'pr', prUrl: 'https://github.com/o/r/pull/7' }] });
    const [f] = diagnose(live({ tasks: [t] }));
    assert.equal(f!.kind, 'unmerged');
    assert.match(f!.text, /pull\/7/);
    assert.deepEqual(diagnose(live({ tasks: [{ ...t, merged: { commit: 'c', at: NOW, branch: 'main', by: 'you', how: 'pr' } }] })), []);
  });

  it('flags a branch whose pull request was never opened, but not a branch kept on purpose', () => {
    const at = { n: 1, engine: 'claude', startedAt: NOW - 4 * 24 * 60 * MIN, endedAt: NOW - 3 * 24 * 60 * MIN, outcome: 'delivered' as const, delivered: 'branch' as const, branch: 'autobots/b' };
    const failed = task({ id: 'b', status: 'delivered', attempts: [{ ...at, reason: 'pushed autobots/b; install gh to open PRs.' }] });
    const [f] = diagnose(live({ tasks: [failed] }));
    assert.equal(f!.kind, 'unmerged');
    assert.match(f!.text, /pushed to autobots\/b .* no pull request was opened/);
    const kept = task({ id: 'k', status: 'delivered', attempts: [{ ...at, reason: 'kept on branch autobots/b: delivery is set to branch' }] });
    assert.deepEqual(diagnose(live({ tasks: [kept] })), []);
  });

  it('keys and durations are stable and short', () => {
    assert.equal(findingKey({ level: 'warn', kind: 'stalled', task: 't1', text: '' }), 'stalled:t1');
    assert.equal(ago(30_000), '30 s');
    assert.equal(ago(125 * MIN), '2 h 5 min');
    assert.equal(ago(3 * 24 * 60 * MIN), '3 days');
  });
});
