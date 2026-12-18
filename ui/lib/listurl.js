// @ts-check
/**
 * A list's filters ride in the address after "?", so a copied link opens the same list: #tasks?f=blocked&repo=web&q=login,
 * #ideas?tab=approved&repo=web.
 * The part before "?" is the page and the open item, as before.
 */

// Address key to view field, per page that keeps its filters in the address.
/** @type {Record<string, [string, string][]>} */
const KEYS = { tasks: [['f', 'filter'], ['repo', 'repo'], ['q', 'q'], ['since', 'since'], ['sort', 'sortTasks']], ideas: [['tab', 'ideaTab'], ['repo', 'repo'], ['sort', 'sortIdeas']], branches: [['repo', 'repo'], ['show', 'brShow']], activity: [['level', 'level']], team: [['by', 'teamBy']], ide: [['repo', 'ideRepo'], ['chat', 'ideChat'], ['file', 'ideFile']], carte: [['sel', 'carteSel']], providers: [['share', 'provShare']], requests: [['app', 'app']], projects: [['q', 'projQ'], ['sort', 'projSort']] };

/** @param {string} hash @returns {{ path: string, query: URLSearchParams }} path without "#" and without the query */
export function splitHash(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  const at = raw.indexOf('?');
  return at < 0 ? { path: raw, query: new URLSearchParams() } : { path: raw.slice(0, at), query: new URLSearchParams(raw.slice(at + 1)) };
}

/** The "?..." part for the page's filters that are set, or "" when none is (or the page has none). @param {string} page @param {Record<string, any>} view */
export function pageQuery(page, view) {
  const q = new URLSearchParams();
  for (const [k, field] of KEYS[page] || []) if (typeof view[field] === 'string' && view[field]) q.set(k, view[field].slice(0, 200));
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** A link with filters wins over the remembered ones; a link without any keeps them. @param {string} page @param {Record<string, any>} view @param {URLSearchParams} query */
export function applyPageQuery(page, view, query) {
  const keys = KEYS[page] || [];
  if (!keys.some(([k]) => query.has(k))) return;
  for (const [k, field] of keys) view[field] = (query.get(k) || '').slice(0, 200);
}
