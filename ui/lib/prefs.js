// @ts-check
// Display preferences (text size, density, motion) and the view you left (page, filters, scroll), kept in this browser
// so autobots reopens the way you had it. No settings screen to save: every choice is remembered as it is made.
// Leaf module: imports nothing, so state.js, nav.js and tests can load it early.

/** @typedef {{ text: string, density: string, motion: string }} DisplayPrefs */
export const PREF_CHOICES = {
  text: [['sm', 'Small'], ['md', 'Normal'], ['lg', 'Large'], ['xl', 'Larger']],
  density: [['compact', 'Compact'], ['comfortable', 'Comfortable'], ['roomy', 'Roomy']],
  motion: [['system', 'Match my computer'], ['reduce', 'Reduce']],
};
/** @type {DisplayPrefs} */
export const PREF_DEFAULTS = { text: 'md', density: 'comfortable', motion: 'system' };
const PREF_KEY = 'ab-display';
const VIEW_KEY = 'ab-view';

/** @param {any} store @param {string} key */
function read(store, key) {
  try { return JSON.parse(store?.getItem(key) || 'null'); } catch { return null; }
}
/** @param {any} store @param {string} key @param {unknown} v */
function write(store, key, v) {
  try { store?.setItem(key, JSON.stringify(v)); } catch { /* private mode or full: keep going without memory */ }
}
const local = () => (typeof localStorage === 'undefined' ? null : localStorage);

/**
 * Saved preferences, with anything unknown or missing replaced by its default.
 * @param {any} [store] @returns {DisplayPrefs}
 */
export function loadPrefs(store = local()) {
  const saved = read(store, PREF_KEY) || {};
  /** @type {any} */ const out = {};
  for (const [k, def] of Object.entries(PREF_DEFAULTS)) {
    const v = saved[k];
    out[k] = PREF_CHOICES[k].some(([id]) => id === v) ? v : def;
  }
  return out;
}
/** Put the preferences on <html> as data attributes; design.css does the rest. Defaults leave no attribute. @param {DisplayPrefs} p */
export function applyPrefs(p, root = typeof document === 'undefined' ? null : document.documentElement) {
  if (!root) return;
  for (const [k, def] of Object.entries(PREF_DEFAULTS)) {
    if (p[k] === def) delete root.dataset[k];
    else root.dataset[k] = p[k];
  }
}
/** Change one preference, apply it and remember it. @param {keyof DisplayPrefs} key @param {string} value */
export function setPref(key, value, store = local()) {
  const p = { ...loadPrefs(store), [key]: value };
  const clean = loadPrefs({ getItem: () => JSON.stringify(p) });
  write(store, PREF_KEY, clean);
  applyPrefs(clean);
  return clean;
}

// ───────── the view you left ─────────
// Filters that narrow a list, per page. Remembered so a reload, or coming back tomorrow, shows the same list.
const VIEW_FIELDS = ['filter', 'repo', 'q', 'app', 'level'];
const ROUTE_RE = /^#[a-z]+(\/[^\s?]*)?(\?[^\s]*)?$/;

/**
 * What was remembered: the filters, the last page (a hash like "#tasks") and the scroll offset of each page.
 * @param {any} [store]
 * @returns {{ filters: Record<string, string>, route: string, scroll: Record<string, number> }}
 */
export function loadView(store = local()) {
  const v = read(store, VIEW_KEY) || {};
  /** @type {Record<string, string>} */ const filters = {};
  for (const k of VIEW_FIELDS) if (typeof v.filters?.[k] === 'string') filters[k] = v.filters[k].slice(0, 200);
  /** @type {Record<string, number>} */ const scroll = {};
  for (const [k, y] of Object.entries(v.scroll || {})) if (ROUTE_RE.test(k) && Number.isFinite(y) && y > 0) scroll[k] = Math.round(Number(y));
  return { filters, route: typeof v.route === 'string' && ROUTE_RE.test(v.route) ? v.route : '', scroll };
}
/**
 * Remember the filters of `view`, the current page and its scroll offset. Only the last 30 pages keep a scroll offset.
 * @param {Record<string, any>} view @param {string} route @param {number} y
 */
export function saveView(view, route, y, store = local()) {
  const was = loadView(store);
  /** @type {Record<string, string>} */ const filters = {};
  for (const k of VIEW_FIELDS) if (typeof view[k] === 'string' && view[k]) filters[k] = view[k];
  const ok = ROUTE_RE.test(route);
  const scroll = { ...was.scroll };
  if (ok) { delete scroll[route]; if (y > 0) scroll[route] = Math.round(y); }
  const keep = Object.entries(scroll).slice(-30);
  write(store, VIEW_KEY, { filters, route: ok ? route : was.route, scroll: Object.fromEntries(keep) });
}
/** The page to open when the address has none: the one you were on, unless it was a single task (those can be gone). */
export const startRoute = (remembered) => (remembered && !/^#(home)?$/.test(remembered) ? remembered.split('/').slice(0, remembered.startsWith('#project/') ? 2 : 1).join('/') : '');
