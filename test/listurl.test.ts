import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { splitHash, tasksQuery, applyTasksQuery } = await import('../ui/lib/' + 'listurl.js');

describe('list filters in the address', () => {
  it('splits the page from its filters', () => {
    const a = splitHash('#tasks/ab12?f=blocked&repo=web');
    assert.equal(a.path, 'tasks/ab12');
    assert.equal(a.query.get('f'), 'blocked');
    assert.equal(splitHash('#tasks').path, 'tasks');
    assert.equal(splitHash('').path, '');
  });

  it('writes only the filters that are set, and reads them back', () => {
    assert.equal(tasksQuery({ filter: '', repo: '', q: '' }), '');
    const qs = tasksQuery({ filter: 'blocked', repo: 'my web', q: 'a&b' });
    const view: Record<string, string> = { filter: 'open', repo: 'x', q: 'old' };
    applyTasksQuery(view, splitHash(`#tasks${qs}`).query);
    assert.deepEqual(view, { filter: 'blocked', repo: 'my web', q: 'a&b' });
  });

  it('keeps remembered filters when the link has none, and clears unset ones when it has some', () => {
    const view: Record<string, string> = { filter: 'done', repo: 'web', q: 'x' };
    applyTasksQuery(view, splitHash('#tasks').query);
    assert.deepEqual(view, { filter: 'done', repo: 'web', q: 'x' });
    applyTasksQuery(view, splitHash('#tasks?f=queued').query);
    assert.deepEqual(view, { filter: 'queued', repo: '', q: '' });
  });
});
