import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// task-notify.js tells screen readers when tasks finish or need you, through the one polite region in the page.
describe('screen reader announcements of task changes', () => {
  it('says nothing for the first state, one sentence for one change, and a count for a burst', async () => {
    const region = { textContent: '' };
    (globalThis as any).document = { getElementById: (id: string) => (id === 'sr-say' ? region : null) };
    const { watchTasks } = await import('../ui/lib/' + 'task-notify.js');
    const said = async () => { await new Promise((r) => setTimeout(r, 150)); const t = region.textContent; region.textContent = ''; return t; };
    const t = (id: string, status: string) => ({ id, repo: 'web', title: `Task ${id}`, status });

    watchTasks([t('a', 'running'), t('b', 'queued'), t('c', 'queued')]);
    assert.equal(await said(), '');
    watchTasks([t('a', 'delivered'), t('b', 'queued'), t('c', 'queued')]);
    assert.equal(await said(), 'Task finished: Task a');
    watchTasks([t('a', 'delivered'), t('b', 'blocked'), t('c', 'delivered')]);
    assert.equal(await said(), 'A task finished. A task failed or needs you.');
    // Nothing changed: nothing is said again.
    watchTasks([t('a', 'delivered'), t('b', 'blocked'), t('c', 'delivered')]);
    assert.equal(await said(), '');
    delete (globalThis as any).document;
  });
});
