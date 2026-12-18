import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { loadPrefs, setPref, applyPrefs, loadView, saveView, startRoute, PREF_DEFAULTS } = await import('../ui/lib/' + 'prefs.js');

/** A stand-in for localStorage. */
function memStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), raw: m };
}

describe('display preferences', () => {
  it('falls back to the defaults for missing, unknown or broken values', () => {
    assert.deepEqual(loadPrefs(memStore()), PREF_DEFAULTS);
    assert.deepEqual(loadPrefs(memStore({ 'ab-display': '{"text":"huge","density":"compact"}' })), { ...PREF_DEFAULTS, density: 'compact' });
    assert.deepEqual(loadPrefs(memStore({ 'ab-display': 'not json' })), PREF_DEFAULTS);
  });
  it('remembers a choice and keeps the others', () => {
    const s = memStore();
    setPref('text', 'lg', s);
    setPref('motion', 'reduce', s);
    assert.deepEqual(loadPrefs(s), { text: 'lg', density: 'comfortable', motion: 'reduce' });
  });
  it('puts only the non-default choices on the root element', () => {
    const root = { dataset: {} as Record<string, string> };
    applyPrefs({ text: 'xl', density: 'comfortable', motion: 'reduce' }, root);
    assert.deepEqual(root.dataset, { text: 'xl', motion: 'reduce' });
    applyPrefs(PREF_DEFAULTS, root);
    assert.deepEqual(root.dataset, {});
  });
});

describe('the view you left', () => {
  it('keeps filters, the page and its scroll offset across a reload', () => {
    const s = memStore();
    saveView({ name: 'tasks', filter: 'blocked', repo: 'vvd', q: '', app: undefined }, '#tasks', 640, s);
    const v = loadView(s);
    assert.deepEqual(v.filters, { filter: 'blocked', repo: 'vvd' });
    assert.equal(v.route, '#tasks');
    assert.equal(v.scroll['#tasks'], 640);
  });
  it('forgets a page offset once you are back at the top, and ignores addresses that are not pages', () => {
    const s = memStore();
    saveView({}, '#ideas', 300, s);
    saveView({}, '#ideas', 0, s);
    saveView({}, 'javascript:alert(1)', 50, s);
    const v = loadView(s);
    assert.equal(v.scroll['#ideas'], undefined);
    assert.equal(v.route, '#ideas');
  });
  it('reopens on the page, not on a single task that may be gone', () => {
    assert.equal(startRoute('#tasks/t-123'), '#tasks');
    assert.equal(startRoute('#project/vvd/t-9'), '#project/vvd');
    assert.equal(startRoute('#home'), '');
    assert.equal(startRoute(''), '');
  });
});
