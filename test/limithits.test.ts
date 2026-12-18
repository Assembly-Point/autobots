import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LIMIT_HITS, LIMIT_MAX_MS, LIMIT_RAN_MS, clearLimit, limitHit, type LimitTrack } from '../src/limithits.ts';

const H = 60 * 60_000;

/** Replays hits every `every` ms; `worked(i)` says whether the engine did other work before hit i; `ran` is each attempt's run time. */
function replay(n: number, every: number, worked: (i: number) => boolean, ran = 5_000) {
  const t: LimitTrack = {};
  let engineAt: number | undefined;
  for (let i = 0; i < n; i++) {
    const now = 1_000_000 + i * every;
    if (worked(i)) engineAt = now - 1;
    const r = limitHit(t, engineAt, now, ran);
    Object.assign(t, r);
    if (r.block) return { t, blockedAt: i + 1 };
  }
  return { t, blockedAt: 0 };
}

describe('limit hits', () => {
  it('a real usage cap never blocks the task: the CLI refuses at once and the engine does nothing else', () => {
    const night = replay(20, 0.5 * H, () => false);
    assert.equal(night.blockedAt, 0);
    assert.equal(night.t.limitHits, 1);
    // A weekly cap, waited out in 30-minute holds for six days.
    assert.equal(replay(6 * 48, 0.5 * H, () => false).blockedAt, 0);
  });
  it('a task whose own output trips the limit is blocked: it runs for minutes each time', () => {
    assert.equal(replay(20, 0.5 * H, () => false, LIMIT_RAN_MS).blockedAt, LIMIT_HITS + 1);
  });
  it('is blocked once the engine keeps working for other tasks', () => {
    assert.equal(replay(20, 0.5 * H, () => true).blockedAt, LIMIT_HITS + 1);
  });
  it('is blocked anyway after the last-resort ceiling', () => {
    assert.equal(replay(1000, 0.5 * H, () => false).blockedAt, LIMIT_MAX_MS / (0.5 * H) + 2);
  });
  it('starts over once cleared', () => {
    const t: LimitTrack = { limitHits: 5, limitSince: 1, limitAt: 2 };
    clearLimit(t);
    assert.deepEqual(t, {});
    assert.equal(limitHit(t, undefined, 10).limitHits, 1);
  });
});
