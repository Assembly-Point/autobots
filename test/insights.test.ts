import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { engineRecords, insights, normalizeReason, suggestEscalations } from '../src/insights.ts';
import type { Attempt, Outcome } from '../src/types.ts';
import { MIN, NOW, task } from './cc-fixtures.ts';

let n = 0;
const att = (engine: string, outcome: Outcome, p: Partial<Attempt> = {}): Attempt => ({ n: ++n, engine, outcome, startedAt: NOW - 60 * MIN, endedAt: NOW - 50 * MIN, ...p });

describe('insights', () => {
  it('rates engines on finished work only, with the median attempt length', () => {
    const r = engineRecords([att('claude', 'delivered'), att('claude', 'verify-failed', { endedAt: NOW - 30 * MIN }), att('claude', 'cancelled'), att('codex', 'interrupted')]);
    assert.deepEqual(r, [
      { engine: 'claude', attempts: 3, delivered: 1, failed: 1, rate: 0.5, medianMin: 10 },
      { engine: 'codex', attempts: 1, delivered: 0, failed: 0, rate: null, medianMin: 10 },
    ]);
  });

  it('normalizes reasons so the same failure groups together', () => {
    assert.equal(normalizeReason('Test failed at /src/a/b.ts line 42 (abc1234ef)'), normalizeReason('test failed at /src/x/y.ts line 7 (99887766aa)'));
    assert.notEqual(normalizeReason('timeout'), normalizeReason('merge conflict'));
  });

  it('finds a check that keeps failing across tasks, ignoring failures that were already on the base', () => {
    const tasks = ['a', 'b', 'c'].map((id) => task({ id, status: 'blocked', attempts: [att('claude', 'verify-failed', { failedCheck: 'npm test' })] }));
    const pre = task({ id: 'd', attempts: [att('claude', 'verify-failed', { failedCheck: 'npm run lint', preexisting: true })] });
    const f = insights([...tasks, pre, task({ id: 'e', attempts: [att('claude', 'verify-failed', { failedCheck: 'npm run lint', preexisting: true })] }), task({ id: 'g', attempts: [att('claude', 'verify-failed', { failedCheck: 'npm run lint', preexisting: true })] })], NOW).findings.filter((x) => x.kind === 'recurring-failure');
    assert.equal(f.length, 1);
    assert.match(f[0]!.text, /app: check "npm test" stopped 3 attempts across 3 tasks/);
  });

  it('proposes one fix per recurring failure, with a stable key and a prompt that forbids skipping tests', () => {
    const tasks = ['a', 'b', 'c'].map((id) => task({ id, status: 'blocked', attempts: [att('claude', 'verify-failed', { failedCheck: 'npm test' })] }));
    const [p, ...more] = insights(tasks, NOW).proposals;
    assert.equal(more.length, 0);
    assert.equal(p!.repo, 'app');
    assert.equal(p!.key, 'insight:app:check:npm test');
    assert.match(p!.prompt, /`npm test` stopped 3 attempts across 3 tasks \(a, b, c\).*Do not skip, disable or loosen/);
    // Two tasks are not a pattern yet.
    assert.deepEqual(insights(tasks.slice(0, 2), NOW).proposals, []);
  });

  it('flags a weak engine, churn and vague tasks, and only inside the window', () => {
    const weak = Array.from({ length: 5 }, (_, i) => task({ id: `w${i}`, status: 'delivered', attempts: [att('lmlink', i ? 'engine-error' : 'delivered')] }));
    const churn = task({ id: 'ch', status: 'blocked', attempts: [att('codex', 'engine-error'), att('codex', 'verify-failed'), att('claude', 'conflict')] });
    const vague = task({ id: 'v', status: 'queued', attempts: [att('claude', 'no-change'), att('claude', 'no-change')] });
    const old = task({ id: 'o', status: 'blocked', attempts: [1, 2, 3].map(() => att('codex', 'engine-error', { startedAt: NOW - 40 * 24 * 60 * MIN })) });
    const kinds = insights([...weak, churn, vague, old], NOW).findings.map((f) => `${f.kind}:${f.task ?? ''}`);
    assert.ok(kinds.includes('engine-weak:'));
    assert.ok(kinds.includes('churn:ch'));
    assert.ok(kinds.includes('vague-task:v'));
    // Churn reads the task's own attempts, so an old stuck task is still churn; the engine table only counts the window.
    assert.ok(kinds.includes('churn:o'));
    assert.equal(insights([old], NOW).attempts, 0);
  });

  it('a retry by a human starts a new round: earlier failures do not count as churn', () => {
    const t = task({ id: 'r', status: 'queued', epoch: 3, attempts: [att('codex', 'engine-error'), att('codex', 'engine-error'), att('codex', 'engine-error')] });
    assert.deepEqual(insights([t], NOW).findings.filter((f) => f.kind === 'churn'), []);
  });

  it('escalates a blocked task to the untried engine with the best record, among ready ones', () => {
    const history = [
      ...Array.from({ length: 4 }, (_, i) => task({ id: `c${i}`, status: 'delivered', attempts: [att('claude', 'delivered')] })),
      ...Array.from({ length: 4 }, (_, i) => task({ id: `a${i}`, status: 'delivered', attempts: [att('api', i ? 'engine-error' : 'delivered')] })),
    ];
    const stuck = task({ id: 'stuck', status: 'blocked', attempts: [att('codex', 'verify-failed'), att('codex', 'verify-failed')] });
    const recs = engineRecords([...history, stuck].flatMap((t) => t.attempts));
    assert.deepEqual(suggestEscalations([stuck], recs).map((e) => [e.task, e.to]), [['stuck', 'claude']]);
    assert.match(suggestEscalations([stuck], recs)[0]!.why, /delivered 100% of 4/);
    // claude is out of quota: the next best ready engine is suggested instead.
    assert.deepEqual(suggestEscalations([stuck], recs, ['codex', 'api']).map((e) => e.to), ['api']);
    // Nothing untried and ready: no suggestion.
    assert.deepEqual(suggestEscalations([stuck], recs, ['codex']), []);
  });

  it('lists the slowest stages first', () => {
    const steps = (key: string, mins: number) => ({ key, label: key, state: 'done' as const, startedAt: NOW - mins * MIN, endedAt: NOW });
    const t = task({ id: 's', attempts: [att('claude', 'delivered', { steps: [steps('verify', 12), steps('engine:claude', 20), steps('deliver', 1)] })] });
    assert.deepEqual(insights([t], NOW).slowStages.map((s) => [s.key, s.avgMin]), [['engine:claude', 20], ['verify', 12], ['deliver', 1]]);
  });
});
