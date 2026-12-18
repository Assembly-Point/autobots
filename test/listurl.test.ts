import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { splitHash, pageQuery, applyPageQuery } = await import('../ui/lib/' + 'listurl.js');

describe('list filters in the address', () => {
  it('splits the page from its filters', () => {
    const a = splitHash('#tasks/ab12?f=blocked&repo=web');
    assert.equal(a.path, 'tasks/ab12');
    assert.equal(a.query.get('f'), 'blocked');
    assert.equal(splitHash('#tasks').path, 'tasks');
    assert.equal(splitHash('').path, '');
  });

  it('writes only the filters that are set, and reads them back', () => {
    assert.equal(pageQuery('tasks', { filter: '', repo: '', q: '' }), '');
    const qs = pageQuery('tasks', { filter: 'blocked', repo: 'my web', q: 'a&b' });
    const view: Record<string, string> = { filter: 'open', repo: 'x', q: 'old' };
    applyPageQuery('tasks', view, splitHash(`#tasks${qs}`).query);
    assert.deepEqual(view, { filter: 'blocked', repo: 'my web', q: 'a&b', since: '', sortTasks: '' });
  });

  it('keeps the Tasks and Ideas sort order in the link, so a shared list comes out in the same order', () => {
    assert.equal(pageQuery('tasks', { filter: 'done', sortTasks: 'old' }), '?f=done&sort=old');
    assert.equal(pageQuery('ideas', { ideaTab: 'approved', sortIdeas: 'score' }), '?tab=approved&sort=score');
    const view: Record<string, string> = { sortTasks: 'new' };
    applyPageQuery('tasks', view, splitHash('#tasks?sort=priority').query);
    assert.equal(view.sortTasks, 'priority');
  });

  it('keeps the Projects filter and sort in the link', () => {
    const qs = pageQuery('projects', { projQ: 'dirty', projSort: '-pushed' });
    const view: Record<string, string> = {};
    applyPageQuery('projects', view, splitHash(`#projects${qs}`).query);
    assert.deepEqual(view, { projQ: 'dirty', projSort: '-pushed' });
  });

  it('keeps remembered filters when the link has none, and clears unset ones when it has some', () => {
    const view: Record<string, string> = { filter: 'done', repo: 'web', q: 'x' };
    applyPageQuery('tasks', view, splitHash('#tasks').query);
    assert.deepEqual(view, { filter: 'done', repo: 'web', q: 'x' });
    applyPageQuery('tasks', view, splitHash('#tasks?f=queued').query);
    assert.deepEqual(view, { filter: 'queued', repo: '', q: '', since: '', sortTasks: '' });
  });

  it('keeps each page to its own keys', () => {
    assert.equal(pageQuery('ideas', { ideaTab: 'approved', repo: 'web', filter: 'blocked' }), '?tab=approved&repo=web');
    assert.equal(pageQuery('home', { filter: 'blocked' }), '');
    assert.equal(pageQuery('activity', { level: 'warn', repo: 'web' }), '?level=warn');
    assert.equal(pageQuery('branches', { repo: 'web', level: 'warn' }), '?repo=web');
    const view: Record<string, string> = { ideaTab: '', repo: '', filter: 'done' };
    applyPageQuery('ideas', view, splitHash('#ideas?tab=rejected').query);
    assert.deepEqual(view, { ideaTab: 'rejected', repo: '', filter: 'done', sortIdeas: '' });
  });

  it('keeps the "since you last looked" limit in the Tasks link', () => {
    assert.equal(pageQuery('tasks', { filter: 'done', since: '1797580000000' }), '?f=done&since=1797580000000');
    const view: Record<string, string> = { filter: 'open', since: '5' };
    applyPageQuery('tasks', view, splitHash('#tasks?f=blocked').query);
    assert.equal(view.since, '');
  });

  it('keeps the Agents grouping in the link', () => {
    assert.equal(pageQuery('team', { teamBy: 'project', repo: 'web' }), '?by=project');
    const view: Record<string, string> = { teamBy: 'computer' };
    applyPageQuery('team', view, splitHash('#team?by=project').query);
    assert.equal(view.teamBy, 'project');
  });

  it('keeps the Ask AI project, chat and open file in the link, and a chat link without them clears the old ones', () => {
    assert.equal(pageQuery('ide', { ideRepo: 'web', ideChat: 'c12', repo: 'api' }), '?repo=web&chat=c12');
    assert.equal(pageQuery('ide', { ideRepo: 'web', ideChat: 'c12', ideFile: 'src/a b.ts' }), '?repo=web&chat=c12&file=src%2Fa+b.ts');
    const view: Record<string, string> = { ideRepo: 'web', ideChat: 'c12', ideFile: 'README.md' };
    applyPageQuery('ide', view, splitHash('#ide?chat=c99').query);
    assert.deepEqual(view, { ideRepo: '', ideChat: 'c99', ideFile: '' });
    applyPageQuery('ide', view, splitHash('#ide?repo=web&file=src%2Fa+b.ts').query);
    assert.equal(view.ideFile, 'src/a b.ts');
  });

  it('keeps the selected Carte node and the Providers share toggle in the link', () => {
    assert.equal(pageQuery('carte', { carteSel: 'prov:groq' }), '?sel=prov%3Agroq');
    const view: Record<string, string> = {};
    applyPageQuery('carte', view, splitHash('#carte?sel=app%3Arunner').query);
    assert.equal(view.carteSel, 'app:runner');
    assert.equal(pageQuery('providers', { provShare: 'tokens' }), '?share=tokens');
    applyPageQuery('providers', view, splitHash('#providers?share=failed').query);
    assert.equal(view.provShare, 'failed');
  });
});
