// @ts-check
/**
 * A list's filters ride in the address after "?", so a copied link opens the same list: #tasks?f=blocked&repo=web&q=login.
 * The part before "?" is the page and the open item, as before.
 */

// Address key to view field, for the Tasks list.
const TASK_KEYS = /** @type {const} */ ([['f', 'filter'], ['repo', 'repo'], ['q', 'q']]);

/** @param {string} hash @returns {{ path: string, query: URLSearchParams }} path without "#" and without the query */
export function splitHash(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  const at = raw.indexOf('?');
  return at < 0 ? { path: raw, query: new URLSearchParams() } : { path: raw.slice(0, at), query: new URLSearchParams(raw.slice(at + 1)) };
}

/** The "?..." part for the Tasks filters that are set, or "" when none is. @param {Record<string, any>} view */
export function tasksQuery(view) {
  const q = new URLSearchParams();
  for (const [k, field] of TASK_KEYS) if (typeof view[field] === 'string' && view[field]) q.set(k, view[field].slice(0, 200));
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** A link with filters wins over the remembered ones; a link without any keeps them. @param {Record<string, any>} view @param {URLSearchParams} query */
export function applyTasksQuery(view, query) {
  if (!TASK_KEYS.some(([k]) => query.has(k))) return;
  for (const [k, field] of TASK_KEYS) view[field] = (query.get(k) || '').slice(0, 200);
}
