import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { appendFindingEvent, FindingTracker, readFindingEvents, recurring, recurringFindings, type FindingEvent } from '../src/findinglog.ts';
import { withHistory } from '../src/opstools.ts';
import type { Task } from '../src/types.ts';
import type { Finding } from '../src/watchdog.ts';
import { watchOnce, type WatchLoopDeps } from '../src/watchloop.ts';
import { MIN, NOW, task } from './cc-fixtures.ts';

const stalled = (id: string, engine = 'codex'): Task => task({ id, status: 'running', updated: NOW - 50 * MIN, attempts: [{ n: 1, engine, startedAt: NOW - 50 * MIN }] });

function loop(tasks: () => Task[], past: FindingEvent[] = []) {
  const events: FindingEvent[] = [];
  const logs: string[] = [];
  const alerts: Finding[] = [];
  const deps: WatchLoopDeps = {
    input: (now) => ({ now, tasks: tasks(), paused: false, serverUp: true, tickAt: now - 1000, pollMs: 5000 }),
    tracker: new FindingTracker((e) => events.push(e), past),
    log: (level, msg) => logs.push(`${level} ${msg}`),
    alert: (f) => alerts.push(f),
  };
  return { deps, events, logs, alerts };
}

describe('watch loop', () => {
  it('announces a problem once, alerts only on critical ones, and records when it ends', () => {
    let tasks = [stalled('a'), task({ id: 'b', status: 'blocked' })];
    const l = loop(() => tasks);
    assert.deepEqual(watchOnce(l.deps, NOW).map((f) => f.kind), ['stalled', 'blocked']);
    assert.deepEqual(watchOnce(l.deps, NOW + MIN), []);
    assert.equal(l.logs.length, 2);
    assert.match(l.logs[0]!, /^err watchdog: "task a" shows no progress for 50 min/);
    assert.deepEqual(l.alerts.map((f) => f.task), ['a']);
    tasks = [];
    watchOnce(l.deps, NOW + 5 * MIN);
    assert.deepEqual(l.events.map((e) => `${e.ev}:${e.kind}${e.ms ? `:${e.ms / MIN}` : ''}`), ['open:stalled', 'open:blocked', 'close:stalled:5', 'close:blocked:5']);
    assert.equal(l.events[0]!.engine, 'codex');
  });

  it('a restart remembers what was already open, so it is not announced again', () => {
    const first = loop(() => [task({ id: 'b', status: 'blocked' })]);
    watchOnce(first.deps, NOW);
    const second = loop(() => [task({ id: 'b', status: 'blocked' })], first.events);
    assert.deepEqual(watchOnce(second.deps, NOW + 10 * MIN), []);
    assert.deepEqual(second.logs, []);
  });

  it('does not report a paused runner as news', () => {
    const l = loop(() => []);
    l.deps.input = (now) => ({ now, tasks: [], paused: true, serverUp: true, tickAt: now, pollMs: 5000 });
    assert.deepEqual(watchOnce(l.deps, NOW), []);
  });

  it('finds what keeps coming back, per engine for stalls', () => {
    const ev = (t: number, ev: 'open' | 'close', key: string, engine?: string, ms?: number): FindingEvent => ({ t, ev, key, kind: 'stalled', level: 'warn', ...(engine ? { engine } : {}), ...(ms ? { ms } : {}) });
    const events = [
      ev(NOW - 3 * MIN, 'open', 'stalled:1', 'codex'), ev(NOW - 2 * MIN, 'close', 'stalled:1', 'codex', 20 * MIN),
      ev(NOW - 2 * MIN, 'open', 'stalled:2', 'codex'), ev(NOW - MIN, 'open', 'stalled:3', 'codex'),
      ev(NOW - MIN, 'open', 'stalled:4', 'claude'),
      ev(NOW - 30 * 24 * 60 * MIN, 'open', 'stalled:old', 'codex'),
    ];
    const r = recurring(events, NOW, 7);
    assert.deepEqual(r.map((x) => [x.kind, x.about, x.times, x.openMin]), [['stalled', 'codex', 3, 20]]);
    assert.deepEqual(recurringFindings(r, 7).map((f) => f.text), ['In the last 7 days agents stalled (codex) 3 times, 20 min in all.']);
    const x = withHistory({ days: 7, findings: [] as Finding[] }, { findingEvents: () => events }, NOW);
    assert.equal(x.findings[0]!.kind, 'recurring-problem');
  });

  it('keeps its history in a file that survives a cut line', () => {
    const home = mkdtempSync(join(tmpdir(), 'ab-findings-'));
    try {
      appendFindingEvent(home, { t: 1, ev: 'open', key: 'k', kind: 'stalled', level: 'warn' });
      appendFindingEvent(home, { t: 2, ev: 'close', key: 'k', kind: 'stalled', level: 'warn', ms: 1 });
      assert.deepEqual(readFindingEvents(home).map((e) => e.ev), ['open', 'close']);
      assert.deepEqual(readFindingEvents(join(home, 'none')), []);
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });
});
