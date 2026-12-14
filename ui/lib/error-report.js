// @ts-check
// The "Copy for AI" button, the recent-action log and the capture of errors that nothing else shows.
import { h, relabel } from './dom.js';
import { copyText } from './clipboard.js';
import { buildPrompt } from './ai-prompt.js';

/** @type {string[]} */ const actions = [];
const note = (s) => { actions.push(`${new Date().toLocaleTimeString([], { hour12: false })} ${s}`); if (actions.length > 10) actions.shift(); };
/** @type {{ message: string, status?: number, method?: string, url?: string, body?: string, code?: string, stack?: string, at: number } | null} */
let lastApi = null;
/** Remember the details of a failed request so the toast that shows it can offer them. @param {Error & { report?: object }} e */
export function noteApiError(e) { lastApi = { message: e.message, at: Date.now(), ...(e.report || {}), stack: e.stack }; }
/** The recorded request failure for this message, if it just happened. @param {string} msg */
const recentApi = (msg) => (lastApi && lastApi.message === msg && Date.now() - lastApi.at < 30000 ? lastApi : null);

let build = /** @type {{ version?: string, commit?: string, builtAt?: string } | null} */ (null);
async function buildInfo() {
  if (build) return build;
  try { build = await (await fetch('api/health')).json(); } catch { build = {}; }
  return build;
}
const labelOf = (el) => {
  const t = el.closest?.('button, a, [role=button], [role=tab], summary, input, select, label') || el;
  const text = (t.getAttribute?.('aria-label') || t.title || t.textContent || t.value || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  return `${t.tagName?.toLowerCase() || 'element'}${text ? ` "${text}"` : ''}`;
};

/**
 * A button that copies a ready-to-paste prompt about this error. `info` is read at click time.
 * @param {() => Partial<import('./ai-prompt.js').ErrorInfo> & { message: string }} info
 */
export function copyForAiBtn(info) {
  const b = h('button', { class: 'btn sm copy-ai', type: 'button', title: 'Copy a prompt describing this error, to paste into an AI assistant' }, 'Copy for AI');
  b.addEventListener('click', async (e) => {
    e.stopPropagation();
    const base = info();
    const api = recentApi(base.message);
    const bi = await buildInfo();
    const text = buildPrompt({
      version: bi.version, commit: bi.commit, builtAt: bi.builtAt,
      doing: actions.at(-1)?.replace(/^\S+ /, ''), screen: `${location.hash || '#'} (${location.pathname})`,
      env: `${navigator.userAgent}; ${innerWidth}x${innerHeight}`, actions: [...actions],
      ...(api ? { message: api.message, status: api.status, method: api.method, url: api.url, body: api.body, code: api.code, stack: api.stack } : {}), ...base,
    });
    relabel(b, (await copyText(text)) ? 'Copied' : 'Copy failed');
    setTimeout(() => relabel(b, 'Copy for AI'), 1800);
  });
  return b;
}

/** Record actions and surface errors that no handler caught, so nothing fails only in the console. @param {(msg: string, err?: boolean, action?: any) => void} toast */
export function installErrorCapture(toast) {
  addEventListener('click', (e) => !/** @type {Element} */ (e.target).closest?.('.copy-ai') && note(`clicked ${labelOf(/** @type {Element} */ (e.target))}`), true);
  addEventListener('hashchange', () => note(`opened ${location.hash || '#'}`));
  let last = '';
  const show = (msg, stack) => {
    if (!msg || /ResizeObserver loop|sign in required/.test(msg)) return;
    if (msg === last) return;
    last = msg; setTimeout(() => (last = ''), 3000);
    lastApi = { message: msg, stack, at: Date.now() };
    toast(msg, true);
  };
  addEventListener('error', (e) => { if (e.error || e.message) show(e.message || String(e.error), e.error?.stack || `${e.filename}:${e.lineno}`); });
  addEventListener('unhandledrejection', (e) => show(e.reason?.message || String(e.reason), e.reason?.stack));
}
