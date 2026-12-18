import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
// @ts-expect-error plain JS module from the dashboard
import { sigOf } from '../ui/lib/sig.js';

const base = () => ({
  now: 1,
  tasks: [{ id: 'a', status: 'queued' }],
  activity: [{ at: 1, msg: 'scan' }],
  ops: [],
  opsDone: [{ id: 'o1' }],
  computer: { tickAt: 1, scanAt: 5, paused: false, machine: { cpu: { usagePercent: 4 } } },
  computers: [{ name: 'pc', seenAt: 1, data: { tickAt: 1 } }],
  subscriptions: { now: 1, accounts: [] },
  providers: [{ id: 'p', health: { status: 'ok' }, stats: { buckets: [{ n: 1 }] } }],
});

describe('sigOf', () => {
  it('ignores the heartbeat and background work the view does not show', () => {
    const a = base(), b = base();
    Object.assign(b, { now: 9, activity: [{ at: 2, msg: 'probe' }], opsDone: [{ id: 'o2' }] });
    b.computer = { ...b.computer, tickAt: 9, scanAt: 50, machine: { cpu: { usagePercent: 40 } } };
    b.computers[0] = { name: 'pc', seenAt: 9, data: { tickAt: 9, machine: { cpu: { usagePercent: 70 } } } } as any;
    b.subscriptions = { now: 9, accounts: [] };
    b.providers = [{ id: 'p', health: { status: 'ok' }, stats: { buckets: [{ n: 5 }] } }];
    assert.equal(sigOf(a, 'tasks'), sigOf(b, 'tasks'));
    assert.equal(sigOf(a, 'projects|x', 'projects'), sigOf(b, 'projects|x', 'projects'));
  });
  it('changes when what the view shows changes', () => {
    const a = base(), b = base();
    b.tasks = [{ id: 'a', status: 'running' }];
    assert.notEqual(sigOf(a, 'tasks'), sigOf(b, 'tasks'));
    const c = base();
    c.activity = [{ at: 2, msg: 'probe' }];
    assert.notEqual(sigOf(a, 'activity'), sigOf(c, 'activity'), 'the Activity view shows the log');
    const d = base();
    d.computer = { ...d.computer, machine: { cpu: { usagePercent: 40 } } };
    assert.notEqual(sigOf(a, 'computers'), sigOf(d, 'computers'), 'the Computers view shows the load');
    const e = base();
    e.providers = [{ id: 'p', health: { status: 'error' }, stats: { buckets: [{ n: 1 }] } }];
    assert.notEqual(sigOf(a, 'tasks'), sigOf(e, 'tasks'), 'a provider going down still counts everywhere');
    const f = base();
    f.providers = [{ id: 'p', health: { status: 'ok' }, stats: { buckets: [{ n: 9 }] } }];
    assert.notEqual(sigOf(a, 'providers'), sigOf(f, 'providers'), 'the Providers page draws the buckets');
    assert.notEqual(sigOf(a, 'tasks'), sigOf(a, 'projects'));
  });
});
