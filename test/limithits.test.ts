import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIMIT_HITS, LIMIT_MAX_MS, clearLimit, limitHit, type LimitTrack } from '../src/limithits.ts';

const H = 60 * 60_000;

/** Replays hits every `every` ms; `worked(i)` says whether the engine did other work before hit i. */
function replay(n: number, every: number, worked: (i: number) => boolean) {
  const t: LimitTrack = {};
  let engineAt: number | undefined;
  let r = { block: false };
  for (let i = 0; i < n; i++) {
    const now = 1_000_000 + i * every;
    if (worked(i)) engineAt = now - 1;
    r = limitHit(t, engineAt, now);
    Object.assign(t, r);
    if (r.block) return { t, blockedAt: i + 1 };
  }
  return { t, blockedAt: 0 };
}

describe('limit hits', () => {
  it('a real usage cap overnight never blocks the task: the engine did nothing else meanwhile', () => {
    const { t, blockedAt } = replay(20, 0.5 * H, () => false); // ten hours of 30-minute holds
    assert.equal(blockedAt, 0);
    assert.equal(t.limitHits, 1);
  });
  it('a task whose own output trips the limit is blocked once the engine keeps working for others', () => {
    const { blockedAt } = replay(20, 0.5 * H, () => true);
    assert.equal(blockedAt, LIMIT_HITS + 1);
  });
  it('is blocked anyway after a day of hits', () => {
    const { blockedAt } = replay(60, 0.5 * H, () => false);
    assert.equal(blockedAt, LIMIT_MAX_MS / (0.5 * H) + 2);
  });
  it('starts over once cleared', () => {
    const t: LimitTrack = { limitHits: 5, limitSince: 1, limitAt: 2 };
    clearLimit(t);
    assert.deepEqual(t, {});
    assert.equal(limitHit(t, undefined, 10).limitHits, 1);
  });
});
