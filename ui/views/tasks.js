// @ts-check
// The Tasks tab.
import { repoPicker, sortFn, sortPicker, taskRow } from '../components.js';
import { newTask } from '../dialogs/new-task.js';
import { api } from '../lib/api.js';
import { toast } from '../lib/dialog.js';
import { $, h } from '../lib/dom.js';
import { emptyState } from '../lib/empty.js';
import { when } from '../lib/format.js';
import { view } from '../shell/nav.js';
import { render } from '../shell/render.js';
import { S, isOpen } from '../state.js';
import { linked, peerTasks } from './peer-tasks.js';
import { syncUrl } from '../panels/drawer.js';
import { pickRows, pickable } from './tasks-pick.js';

/** Approves what the list shows: one project when the list is narrowed to it, and says how many. */
let approving = false; // a double click sent the approval twice
async function approveAll(repo) {
  if (approving) return;
  approving = true;
  try {
    const { approved } = await api('/api/inbox/approve', repo ? { repo } : {});
    toast(approved === 1 ? 'Approved 1 task' : `Approved ${approved} tasks`);
  } catch (e) { toast(e.message, true); } finally { approving = false; }
}

/**
 * Approve all, with the count on the button. Across projects its tip names each one, so nobody approves work in a
 * project they did not mean to by pressing it on an unfiltered list.
 */
function approveButton() {
  const inbox = S.tasks.filter((t) => t.status === 'inbox' && (!view.repo || t.repo === view.repo));
  if (!inbox.length) return null;
  const by = new Map();
  for (const t of inbox) by.set(t.repo, (by.get(t.repo) || 0) + 1);
  const n = inbox.length;
  const where = [...by].map(([r, k]) => `${r} (${k})`).join(', ');
  const tip = by.size > 1 ? `Queue the ${n} tasks waiting for approval in ${by.size} projects: ${where}` : 'Queue every task waiting for approval';
  return h('button', { class: 'btn', title: tip, onclick: () => approveAll(view.repo) }, view.repo ? `Approve all ${n} in ${view.repo}` : n === 1 ? 'Approve 1' : `Approve all ${n}`);
}

// Empty-state text per filter: say what the list is for and what to do next.
const EMPTY_HINT = {
  open: ['Nothing open right now', 'New tasks, and the ones bots are working on, show up here.'],
  running: ['Nothing is running right now', 'Queued tasks start on their own.'],
  queued: ['The queue is empty', 'New tasks wait here until a bot picks them up.'],
  blocked: ['Nothing needs you', 'Blocked tasks appear here with the reason.'],
  done: ['No finished tasks yet', 'Delivered and cancelled tasks show up here.'],
};
// An empty list says why it is empty and offers the way out: clear the filters you set (they are remembered), or add a task.
function emptyTasks(f) {
  const narrowed = !!(view.repo || view.q);
  const clear = { label: 'Clear filters', run: () => { view.repo = ''; view.q = ''; render(true); } };
  const add = { label: 'New task', run: () => newTask(view.repo || undefined), primary: !narrowed };
  if (!S.tasks.length) return emptyState({ icon: 'tasks', title: 'No tasks yet', text: 'Describe a change and a bot picks it up, in any of your projects.', actions: [add] });
  if (view.q) return emptyState({ icon: 'search', title: `No tasks match “${view.q}”`, text: view.repo ? `Only ${view.repo} is shown.` : null, actions: [clear, add] });
  if (view.repo) return emptyState({ icon: 'tasks', title: `No ${f === 'all' ? '' : f + ' '}tasks for ${view.repo}`, actions: [clear, add] });
  const [title, text] = EMPTY_HINT[f] || ['No tasks match this filter', null];
  return emptyState({ icon: f === 'blocked' ? 'check' : 'tasks', title, text, actions: f === 'all' ? [add] : [{ label: 'Show all tasks', run: () => { view.filter = 'all'; render(true); }, primary: false }, add] });
}
// "All" and "Done" can hold the 300 kept tasks, rebuilt on every update and every keystroke in the filter. Draw a page
// at a time; a new filter, project or search starts again from the first page.
const STEP = 100;
const PAGE = { key: '', n: STEP };
/** @param {string} key */
function limitFor(key) {
  if (PAGE.key !== key) (PAGE.key = key), (PAGE.n = STEP);
  return PAGE.n;
}

export function tasksView() {
  if (view.name === 'tasks') syncUrl();
  // With nothing open but tasks waiting on you, open on those instead of an empty list.
  const f = view.filter || (!S.tasks.some(isOpen) && S.tasks.some((t) => t.status === 'blocked') ? 'blocked' : 'open');
  const q = (view.q || '').toLowerCase();
  const sets = { open: (t) => isOpen(t), running: (t) => t.status === 'running', queued: (t) => t.status === 'queued' || t.status === 'inbox', blocked: (t) => t.status === 'blocked', done: (t) => t.status === 'delivered' || t.status === 'cancelled', all: () => true };
  // "Since you last looked" on Home opens this list limited to what changed after that time (?since=<ms>).
  const since = Number(view.since) || 0;
  const fresh = (t) => !since || (t.updated || 0) > since;
  const list = S.tasks.filter(sets[f]).filter(fresh).filter((t) => !view.repo || t.repo === view.repo).filter((t) => !q || `${t.title} ${t.repo} ${t.id} ${t.source}`.toLowerCase().includes(q)).sort(sortFn('tasks'));
  const inRepo = (t) => (!view.repo || t.repo === view.repo) && fresh(t);
  // The lists of linked computers show under the same filter, so they count too.
  const peerList = S.hosted ? [] : linked().flatMap((c) => c.feed.tasks || []);
  const seg = (k, label) => h('button', { class: `btn${f === k ? ' primary' : ''}`, onclick: () => ((view.filter = k), render(true)) }, label, ' ', h('span', { class: 'cnt' }, S.tasks.filter(inRepo).filter(sets[k]).length + peerList.filter(inRepo).filter(sets[k]).length));
  return h(
    'div',
    null,
    h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center' }, seg('open', 'Open'), seg('running', 'Running'), seg('queued', 'Queued'), seg('blocked', 'Blocked'), seg('done', 'Done'), seg('all', 'All'), repoPicker(S.tasks.filter(sets[f])), sortPicker('tasks'), h('input', { id: 'tq', type: 'search', 'data-nodraft': '', placeholder: 'Filter… (press /)', title: 'Filter by title, project, id or source',value: view.q || '', style: 'flex:1;min-width:140px;width:auto', oninput: (e) => { const at = e.target.selectionStart; view.q = e.target.value; render(true); const q = /** @type {HTMLInputElement|null} */ ($('#tq')); q?.focus(); q?.setSelectionRange(at, at); } }), approveButton(), h('button', { class: 'btn primary', onclick: () => newTask(view.repo || undefined) }, 'New task')),
    since ? h('div', { class: 'since-bar muted sm' }, h('span', null, 'Only tasks changed after'), h('span', null, new Date(since).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })), h('span', null, '(', when(since), ')'), h('button', { type: 'button', class: 'btn sm', onclick: () => ((view.since = ''), render(true)) }, 'Show all')) : null,
    pickable(f) && list.length > 1 && !S.hosted
      ? pickRows(list.slice(0, limitFor(`${f}|${view.repo || ''}|${q}`)), f, list)
      : h('div', { class: 'box' }, list.length ? list.slice(0, limitFor(`${f}|${view.repo || ''}|${q}`)).map((t) => taskRow(t, true, null, f === 'blocked')) : emptyTasks(f)),
    list.length > PAGE.n ? h('div', { class: 'feed-more' }, h('button', { type: 'button', class: 'btn sm', onclick: () => ((PAGE.n += STEP), render(true)) }, `Show ${Math.min(STEP, list.length - PAGE.n)} more of ${list.length}`)) : null,
    peerTasks((t) => sets[f](t) && fresh(t) && (!q || `${t.title} ${t.repo} ${t.id} ${t.source}`.toLowerCase().includes(q)), view.repo),
  );
}
