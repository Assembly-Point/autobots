// @ts-check
// Browser notifications when a task finishes, fails or needs you. Off until you turn it on in Settings; kept per browser.
import { announce } from './announce.js';
import { tr } from './i18n.js';
const KEY = 'ab-notify';
const SAY = { delivered: 'Task finished', blocked: 'Task failed or needs you', inbox: 'Task needs your approval' };
/** @type {Map<string, string> | null} */
let seen = null;

export const canNotify = () => typeof Notification !== 'undefined';
export function notifyOn() {
  try { return canNotify() && localStorage.getItem(KEY) === 'on' && Notification.permission === 'granted'; } catch { return false; }
}
/** Turn notifications on (asking the browser's permission) or off. Resolves to what they are now. @param {boolean} on */
export async function setNotify(on) {
  const granted = on && canNotify() && (await Notification.requestPermission()) === 'granted';
  try { localStorage.setItem(KEY, granted ? 'on' : 'off'); } catch {}
  return granted;
}
/** Call with every new state. The first call only learns where things stand. @param {{ id: string, repo: string, title: string, status: string }[]} tasks */
export function watchTasks(tasks) {
  if (!tasks) return;
  // Screen readers hear the same moments, whether or not browser notifications are on. A burst says how many.
  if (seen) {
    const changed = tasks.filter((t) => SAY[t.status] && seen?.get(t.id) !== t.status);
    if (changed.length === 1) announce(`${SAY[changed[0].status]}: ${changed[0].title}`);
    else if (changed.length > 1) {
      const n = (/** @type {string} */ s) => changed.filter((t) => t.status === s).length;
      const say = (/** @type {string} */ s, /** @type {string} */ one, /** @type {string} */ many) => (n(s) === 1 ? one : n(s) ? `${n(s)} ${many}` : '');
      announce([say('delivered', 'A task finished', 'tasks finished'), say('blocked', 'A task failed or needs you', 'tasks failed or need you'), say('inbox', 'A task needs your approval', 'tasks need your approval')].filter(Boolean).map((x) => tr(x)).join('. ') + '.'); // each sentence on its own: the joined text is not in the catalog
    }
  }
  if (seen && notifyOn()) {
    for (const t of tasks) {
      const say = SAY[t.status];
      if (!say || seen.get(t.id) === t.status) continue;
      try {
        const n = new Notification(say, { body: `${t.repo}: ${t.title}`, tag: t.id, icon: 'favicon.svg' });
        n.onclick = () => { focus(); location.hash = `#tasks/${encodeURIComponent(t.id)}`; n.close(); };
      } catch { /* Android browsers only allow notifications from a service worker */ }
    }
  }
  seen = new Map(tasks.map((t) => [t.id, t.status]));
}
