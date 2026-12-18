import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { awaySummary, dismissAway } = await import('../ui/lib/' + 'away.js');

const at = 1_000_000;
const task = (status: string, updated: number) => ({ status, updated });

describe('awaySummary', () => {
  it('counts what was delivered or got stuck after you left, and nothing from before', () => {
    const tasks = [task('delivered', at + 1), task('delivered', at + 5), task('delivered', at - 1), task('blocked', at + 2), task('blocked', at - 9), task('queued', at + 3), task('running', at + 4)];
    assert.deepEqual(awaySummary(tasks, at), { at, delivered: 2, blocked: 1, unmerged: 0, failing: 0 });
  });

  it('counts queued tasks whose engine failed after you left, so a night of failures is not a quiet one', () => {
    const queued = (outcome: string, endedAt: number) => ({ status: 'queued', updated: endedAt, attempts: [{ outcome: 'engine-error', endedAt: at - 50 }, { outcome, endedAt }] });
    const tasks = [queued('engine-error', at + 10), queued('engine-error', at + 20), queued('engine-error', at - 5), queued('cancelled', at + 30)];
    assert.deepEqual(awaySummary(tasks, at), { at, delivered: 0, blocked: 0, unmerged: 0, failing: 2 });
  });

  it('counts a delivery whose merge failed apart, never as delivered', () => {
    const failed = { status: 'delivered', updated: at + 1, note: 'Merge failed: conflict in a.ts' };
    const landed = { status: 'delivered', updated: at + 1, note: 'Merge failed earlier', merged: { at: at + 2 } };
    assert.deepEqual(awaySummary([failed, landed], at), { at, delivered: 1, blocked: 0, unmerged: 1, failing: 0 });
  });

  it('says nothing when nothing changed, or when you were never here before', () => {
    assert.equal(awaySummary([task('queued', at + 1), task('delivered', at - 1)], at), null);
    assert.equal(awaySummary([task('delivered', at + 1)], 0), null);
  });

  it('stays quiet once dismissed', () => {
    dismissAway();
    assert.equal(awaySummary([task('delivered', at + 1)], at), null);
  });
});
