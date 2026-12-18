import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergeTask } from '../src/merge.ts';
import type { Task } from '../src/types.ts';

describe('a merge that throws', () => {
  it('says why on the task and in the log, and frees the task for another try', async () => {
    const task = { id: 't1', title: 'Add a footer', repo: 'web', status: 'delivered', note: '', phase: 'rebasing' } as unknown as Task;
    const logs: string[] = [];
    const merging = new Set<string>();
    const host = {
      cfg: { home: '/nonexistent', verifyTimeoutMs: 1000 },
      log: { add: (_lvl: string, msg: string) => void logs.push(msg) },
      repo: () => ({ name: 'web', defaultBranch: 'main' }),
      mergeable: () => true,
      merging,
      lock: () => () => Promise.reject(new Error('git index.lock exists')),
      set: (t: Task, fn: (x: Task) => void) => fn(t),
      tick: () => {},
    };
    const r = await mergeTask(host as never, task);
    assert.deepEqual(r, { ok: false, reason: 'git index.lock exists' });
    assert.equal(task.note, 'Merge failed: git index.lock exists');
    assert.equal((task as unknown as { phase?: string }).phase, undefined);
    assert.ok(logs.some((l) => l.includes('could not merge "Add a footer": git index.lock exists')));
    assert.equal(merging.size, 0);
  });
});
