import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Store } from '../src/store.ts';
import type { Task } from '../src/types.ts';

test('old history is pruned, but a failed merge and a goal\'s tasks are kept', () => {
  const home = mkdtempSync(join(tmpdir(), 'ab-prune-'));
  try {
    const store = new Store(home);
    const t = (id: string, updated: number, extra: Partial<Task> = {}) => ({ id, repo: 'r', prompt: 'p', title: id, status: 'delivered', priority: 2, created: updated, updated, attempts: [], ...extra }) as Task;
    store.mutate((s) => {
      s.tasks.push(t('stuck', 1, { note: 'Merge failed: conflict in a.ts' }));
      s.tasks.push(t('goalwork', 2));
      s.goals.push({ id: 'g', text: 'goal', created: 0, status: 'active', items: [{ repo: 'r', state: 'task', taskId: 'goalwork' }] });
      for (let i = 0; i < 310; i++) s.tasks.push(t(`old${i}`, 10 + i));
    });
    const ids = new Set(store.state.tasks.map((x) => x.id));
    assert.ok(ids.has('stuck'));
    assert.ok(ids.has('goalwork'), 'a goal keeps its tasks');
    assert.equal(ids.has('old0'), false);
    assert.equal(store.state.tasks.length, 302);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('only the newest 100 goals are kept (and any still planning), so old goals stop pinning their tasks', () => {
  const home = mkdtempSync(join(tmpdir(), 'ab-prune-'));
  try {
    const store = new Store(home);
    store.mutate((s) => {
      s.goals.push({ id: 'oldplan', text: 'still planning', created: 0, status: 'planning', items: [] });
      for (let i = 1; i <= 120; i++) s.goals.unshift({ id: `g${i}`, text: 'goal', created: i, status: 'done', items: [] });
    });
    const ids = store.state.goals.map((g) => g.id);
    assert.equal(ids.length, 101);
    assert.ok(ids.includes('oldplan'), 'a goal being planned is never dropped');
    assert.ok(ids.includes('g120') && ids.includes('g21'));
    assert.equal(ids.includes('g20'), false);
    assert.equal(ids[0], 'g120', 'order is kept');
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
