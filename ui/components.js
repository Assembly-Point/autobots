// @ts-check
// Building blocks shared by several views: task rows, goal cards, KPI tiles, project tags and pickers, sorting.
import { copyBtn, copyText } from './lib/clipboard.js';
import { openTaskDetail } from './dialogs/task-detail.js';
import { api } from './lib/api.js';
import { act, slowNotice, toast } from './lib/dialog.js';
import { h, ico, pressable } from './lib/dom.js';
import { fmtDur, when } from './lib/format.js';
import { tr } from './lib/i18n.js';
import { menuButton } from './lib/popmenu.js';
import { closeDrawer, drawerId, openTask, syncUrl } from './panels/drawer.js';
import { view } from './shell/nav.js';
import { render } from './shell/render.js';
import { S, askLine, badge, engineName, mergeFailed, openKeys, retryingTask, task, taskBadge } from './state.js';

// Which project a task, idea or goal item is about. Always shown first so a card is never ambiguous.
// Clicking it lists every task for that project.
export function repoTag(name) {
  const r = S?.repos?.find((x) => x.name === name);
  const tip = ['Project: ' + name, r?.remote ? 'origin: ' + r.remote : r ? 'no origin (local only)' : 'not found on disk', 'Click to see all tasks for this project'].join('\n');
  return h('button', { type: 'button', class: 'repo', title: tip, 'aria-label': 'Project ' + name + ', show its tasks', onclick: (e) => { e.stopPropagation(); e.preventDefault(); showRepo(name); } },
    ico('repo', '', 12), h('span', null, name), r?.remote && r.remote.split('/').pop().toLowerCase() !== name.split('/').pop().toLowerCase() ? h('span', { class: 'repo-r' }, r.remote) : null);
}
// A project name anywhere opens that project's page: its agents, what needs you, what is next and what landed.
export function showRepo(name) {
  if (drawerId) closeDrawer();
  view.project = name;
  location.hash = `#project/${encodeURIComponent(name)}`;
}
// Project picker shared by Tasks and Ideas: narrows the list to one repo.
export function repoPicker(items) {
  // Your project order (A to Z until you set one), then any project no longer on disk, A to Z.
  const names = [...new Set([...(S.repos || []).map((r) => r.name), ...items.map((x) => x.repo).sort((a, b) => a.localeCompare(b))])];
  const n = (name) => items.filter((x) => x.repo === name).length;
  return h('select', { class: 'repo-pick', 'aria-label': 'Project', title: 'Show only one project', onchange: (e) => ((view.repo = e.target.value || ''), render(true)) },
    h('option', { value: '', selected: !view.repo }, `All projects (${items.length})`),
    names.map((r) => h('option', { value: r, selected: view.repo === r }, `${r} (${n(r)})`)));
}

export { sigOf } from './lib/sig.js';

// ───────── components ─────────
/**
 * One task as a list row. `pick` adds a tick box at the front for batch selection: `on` is whether it is ticked, and
 * `toggle` gets the click (so it can read shiftKey for a range). Ticking never opens the task.
 * @param {any} t @param {boolean} [onClick] @param {{ on: boolean, toggle: (e: MouseEvent) => void } | null} [pick]
 */
export function taskRow(t, onClick = true, pick = null, calm = false) {
  const a = t.attempts.at(-1);
  const meta = [h('span', { class: 'mono' }, t.id), h('span', null, 'opened ', when(t.created))];
  // The hosted copy merges every computer that publishes, so say where each task lives and on which branch.
  if (t.computer) meta.push(h('span', null, 'on ', h('b', null, t.computer)));
  if (t.computer && t.status === 'running') meta.push(h('span', { class: 'mono' }, `autobots/${t.id}`));
  if (t.status === 'running' && a) meta.push(h('span', null, `attempt ${a.n} · `, when(a.startedAt, 'elapsed')));
  else if (t.attempts.length) meta.push(h('span', null, `${t.attempts.length} attempt${t.attempts.length > 1 ? 's' : ''}`));
  // Work with a picture is the quickest to review: say so in lists, where Home's screenshot cards do not reach.
  if (t.status === 'delivered' && t.evidence?.length) meta.push(h('span', { title: 'Open the task to see it' }, t.evidence.length > 1 ? `${t.evidence.length} screenshots` : 'screenshot'));
  // A provider's "retry in 60 seconds", quoted hours later, reads as live: say when that try was.
  if (retryingTask(t) && a?.endedAt) meta.push(h('span', null, h('span', null, 'last try'), ' ', when(a.endedAt)));
  // The watchdog's view (src/watchdog.ts): a spinner for days, or a queue slot for a week, is not progress.
  // A long queue while the runner is paused is the person's own choice, not an alarm.
  const stuck = ['running', 'queued'].includes(t.status) && !(t.status === 'queued' && S?.computer?.paused) ? S?.stuck?.[t.id] : null;
  if (stuck) meta.push(h('span', { class: 's-blocked', title: stuck.kind === 'queued-long' ? 'Queued for a long time: check that an engine is free and the project is not paused.' : 'Nothing has moved for a while: open it to look at the log, or cancel and retry.' },
    stuck.kind === 'running-no-attempt' ? 'Nothing in progress' : [h('span', null, stuck.kind === 'stalled' ? 'No progress for' : 'Waiting for'), ' ', h('span', null, fmtDur(stuck.for ?? 0))]));
  const gone = S?.repos && ['inbox', 'queued', 'blocked'].includes(t.status) && !S.repos.some((r) => r.name === t.repo);
  let line = gone ? 'Project not found on disk or ignored. This task will be cancelled.' : t.status === 'running' ? t.phase : t.status === 'blocked' && t.ask ? [askLine(t), '. ', t.ask.why] : t.note || t.phase || a?.reason;
  // Every queued row carried the same long list of engines and why each is unavailable. Say it short; the full text stays in the tooltip.
  const full = typeof line === 'string' && /^waiting for an engine \(/.test(line) ? line : null;
  if (full) line = 'Waiting for an engine';
  return h(
    'div',
    {
      class: `row${onClick ? ' click' : ''}${pick?.on ? ' picked' : ''}`, 'data-task': t.id,
      tabindex: onClick ? '0' : null, 'aria-haspopup': onClick ? 'dialog' : null,
      onclick: onClick ? (e) => openTaskDetail(t, e.currentTarget) : null,
      onkeydown: onClick ? (e) => {
        if (e.target === e.currentTarget && e.key === 'Enter' && !e.repeat) {
          e.preventDefault();
          openTaskDetail(t, e.currentTarget);
        }
      } : null,
    },
    pick ? pickBox(t, pick) : null,
    h('span', { class: `row-ico s-${t.status}`, 'aria-hidden': 'true' }, ico(t.status, t.status === 'running' && !stuck ? 'spin' : '')),
    h(
      'div',
      { class: 'grow' },
      h('div', { class: 'title' }, repoTag(t.repo), ' ', h('span', { 'data-notr': '' }, t.title), ' ', t.status === 'blocked' && !calm ? taskBadge(t) : null, ' ', t.priority === 1 ? h('span', { class: 'label p1' }, 'p1') : null, ' ', t.source !== 'manual' ? h('span', { class: 'label', title: t.source === 'goal' ? goalText(t) : null }, t.source) : null),
      h('div', { class: 'meta' }, ...meta),
      line ? h('div', { class: `meta row-note ${t.status === 'blocked' || mergeFailed(t) ? 's-blocked' : ''}`, title: full || [line].flat().map((x) => (x instanceof Node ? x.textContent : tr(String(x)))).join('') }, line) : null,
      t.status === 'running' && !stuck ? h('div', { class: 'shimmer' }) : null,
    ),
    h('div', { class: 'row-acts' }, rowActions(t), t.status === 'blocked' ? null : taskBadge(t)),
  );
}

// The tick box in front of a row. Its cell is a bigger target than the box itself; a click anywhere in it toggles,
// and never reaches the row (which would open the task).
function pickBox(t, pick) {
  const box = h('input', { type: 'checkbox', checked: pick.on, 'aria-label': `Select ${t.title}`, onclick: (e) => { e.stopPropagation(); pick.toggle(e); } });
  return h('span', { class: 'row-pick', title: 'Select. Shift-click selects a range.', onclick: (e) => { e.stopPropagation(); if (e.target !== box) pick.toggle(e); } }, box);
}

// Inline per-row actions, mirroring the drawer and context menu. Clicks never open the drawer.
// What a task becomes the moment you click, before the runner confirms. The next state push has the real status.
const AFTER = { approve: 'queued', retry: 'queued', cancel: 'cancelled' };
/** Show the result of a task action at once, then ask the runner; put the old status back if it refuses. */
export async function taskAction(t, path, ok) {
  const was = t.status;
  if (AFTER[path]) { t.status = AFTER[path]; render(true); }
  const answered = slowNotice();
  try {
    await api(`/api/tasks/${t.id}/${path}`, {});
    answered();
    // A queued task that you cancel goes back exactly where it was with Retry, so offer that instead of asking first.
    if (path === 'cancel' && was === 'queued') toast(ok || 'Cancelled', false, { label: 'Undo', icon: 'undo', run: () => taskAction(t, 'retry', 'Back in the queue') });
    // A running task stops a moment after the click; Undo queues it again (it starts over), once the runner has let go of it.
    else if (path === 'cancel' && was === 'running') toast('Cancelled. The work in progress was stopped.', false, { label: 'Undo', icon: 'undo', run: () => void requeue(t) });
    else if (ok) toast(ok);
  } catch (e) {
    answered();
    t.status = was;
    render(true);
    toast(e.message, true);
  }
}
/** Retry a task that is still winding down after a cancel: the runner refuses until the attempt has ended. */
async function requeue(t, tries = 8) {
  try {
    await api(`/api/tasks/${t.id}/retry`, {});
    toast('Queued again. It starts over.');
  } catch (e) {
    if (tries > 1 && /cannot be retried|not_retryable|running/i.test(e.message)) return void setTimeout(() => void requeue(t, tries - 1), 750);
    toast(e.message, true);
  }
}
// A row leaves its list the moment its action is clicked, so the second click of a double-click would land on the
// next row's button and act on another task. Ignore it, and any row click right after one, and a task already in flight.
const ROW = { at: 0, busy: /** @type {Set<string>} */ (new Set()) };
function rowActions(t) {
  const btn = (label, cls, path, ok) => h('button', { class: `btn sm ${cls}`, type: 'button', onclick: async (e) => {
    e.stopPropagation();
    if (e.detail > 1 || Date.now() - ROW.at < 600 || ROW.busy.has(t.id)) return;
    ROW.at = Date.now();
    ROW.busy.add(t.id);
    e.currentTarget.disabled = true;
    e.currentTarget.setAttribute('aria-busy', 'true');
    try { await taskAction(t, path, ok); } finally { ROW.busy.delete(t.id); }
  } }, label);
  const out = [];
  if (S?.hosted) return [copyBtn(() => t.id)]; // the read-only copy refuses every change
  if (t.status === 'inbox') out.push(btn('Approve', 'primary', 'approve', 'Approved'));
  // A blocked task has one main action. The rest sit in a menu, and the state is a chip beside the title, never among the buttons.
  if (t.status === 'blocked') {
    // Retrying a task whose project is gone can never work, so Cancel is the main action and Retry moves into the menu.
    const gone = S?.repos && !S.repos.some((r) => r.name === t.repo);
    return [gone ? btn('Cancel', 'danger', 'cancel', 'Cancelled') : btn('Retry', 'primary', 'retry', 'Queued again'), menuButton({ icon: 'more', title: 'More actions', caret: false, cls: 'btn sm icon', items: [
      gone ? null : { label: 'Cancel the task', icon: 'cancelled', danger: true, run: () => act(`/api/tasks/${t.id}/cancel`, {}, 'Cancelled') },
      // The blocked note often says to try another engine: offer it here, not only in the task panel.
      ...(gone ? [] : (S?.engines || []).filter((e) => e.ready && e.name !== t.attempts.at(-1)?.engine).map((e) => ({ label: `Retry with ${engineName(e.name)}`, icon: 'retry', run: () => act(`/api/tasks/${t.id}/apply`, { type: 'retry_with_engine', value: e.name }, 'Queued on the new engine') }))),
      { label: 'Copy the ID', icon: 'copy', run: async () => { await copyText(t.id); toast('Copied', false); } },
      { label: 'Open the log', icon: 'external', run: () => openTaskDetail(t) },
    ] })];
  }
  // A merge that failed is the one thing left to do on a delivered task: offer it on the row, not only in the panel.
  if (mergeFailed(t) && S?.repos?.some((r) => r.name === t.repo)) out.push(btn('Merge again', 'primary', 'merge', 'Merging…'));
  if (t.status === 'blocked' || t.status === 'cancelled') out.push(btn('Retry', 'primary', 'retry', 'Queued again'));
  if (['inbox', 'queued', 'running', 'blocked'].includes(t.status)) out.push(btn('Cancel', 'danger', 'cancel', 'Cancelled'));
  out.push(copyBtn(() => t.id));
  return out;
}

/** The goal a task was planned from, for the tooltip of its "goal" label. */
const goalText = (t) => { const g = t.goal && S?.goals?.find((x) => x.id === t.goal); return g ? `From the goal: ${g.text}` : 'Planned from a goal'; };

export function goalCard(g) {
  const key = `goal:${g.id}`;
  const items = g.items.map((it) => {
    const t = it.taskId ? task(it.taskId) : null;
    // Goals saved before a failed plan marked its projects: never spin under a failed goal.
    const st = it.state === 'task' ? t?.status || 'queued' : g.status === 'failed' && it.state === 'planning' ? 'error' : it.state;
    const text = t ? (t.status === 'blocked' && t.ask ? askLine(t) : null) || t.note || t.phase || t.attempts.at(-1)?.reason || it.reason : it.reason;
    return h(
      'li',
      { class: t ? 'click' : '', ...pressable(t ? () => openTask(t.id) : null) },
      h('span', { class: `s-${st}`, style: 'margin-top:2px' }, ico(st, st === 'running' || st === 'planning' ? 'spin' : '')),
      h('div', { class: 'grow' }, repoTag(it.repo), t ? [' ', h('span', null, t.title)] : null, text ? h('div', { class: 'meta' }, text) : null),
      t ? taskBadge(t) : it.state === 'skipped' ? h('span', { class: 'label' }, 'not needed') : null,
    );
  });
  const pct = g.planned ? Math.round((g.done / g.planned) * 100) : g.status === 'planning' ? 0 : 100;
  const d = h(
    'details',
    { class: 'box', 'data-k': key, open: openKeys.has(key) || (!openKeys.has('~' + key) && g.status !== 'done') },
    h(
      'summary',
      { class: 'box-h' },
      ico('chev', 'chev'),
      h('span', { class: 'grow', style: 'font-weight:600;overflow-wrap:anywhere' }, g.text),
      g.planned ? h('span', { class: 'muted sm' }, `${g.done}/${g.planned}`) : null,
      badge(g.status),
    ),
    // No bar when nothing was planned: a full green bar over "nothing done" read as a finished goal.
    h('div', { class: 'row goal-meta', style: 'align-items:center;padding:8px 16px' }, g.planned || g.status === 'planning' ? h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` })) : g.status === 'failed' ? h('span', { class: 'grow' }) : h('span', { class: 'muted sm grow' }, 'No task was needed.'), // While planning, say how far it got: each project is read in turn and this can take minutes.
      g.status === 'planning' && g.items.length > 1 ? h('span', { class: 'muted sm', style: 'margin-right:8px' }, `${g.items.filter((i) => i.state !== 'planning').length} of ${g.items.length} projects planned`) : null,
      h('span', { class: 'muted sm' }, h('span', null, 'requested'), ' ', when(g.created)),
      // A goal plans every project in turn: let it be stopped; projects not reached yet are skipped, tasks already made stay.
      g.status === 'planning' && !S.hosted ? h('button', { type: 'button', class: 'btn sm', style: 'margin-left:8px', title: 'Stop planning. Projects not reached yet are skipped; tasks already made stay.', onclick: async (e) => {
        e.currentTarget.disabled = true;
        try { await api(`/api/goals/${encodeURIComponent(g.id)}/stop`, {}); toast('Planning stopped'); } catch (x) { toast(x.message, true); }
      } }, 'Stop planning') : cancelRest(g)),
    g.error ? h('div', { class: 'row s-failed' }, g.error) : null,
    h('ul', { class: 'tree' }, items),
  );
  d.addEventListener('toggle', () => (d.open ? (openKeys.add(key), openKeys.delete('~' + key)) : (openKeys.delete(key), openKeys.add('~' + key))));
  return d;
}

/**
 * Give up on the rest of a goal: cancel its tasks that are waiting or blocked, in one click. Running ones finish.
 * Undo puts them back in the queue, as cancelling from the Tasks list does.
 */
function cancelRest(g) {
  if (S.hosted || g.status === 'done' || g.status === 'failed') return null;
  const rest = g.items.map((i) => (i.taskId ? task(i.taskId) : null)).filter((t) => t && ['inbox', 'queued', 'blocked'].includes(t.status));
  if (!rest.length) return null;
  const n = rest.length;
  const each = async (op, list) => {
    const ok = [];
    for (const t of list) { try { await api(`/api/tasks/${t.id}/${op}`, {}); ok.push(t); } catch (e) { toast(`${t.id}: ${e.message}`, true); } }
    return ok;
  };
  return h('button', { type: 'button', class: 'btn sm danger', style: 'margin-left:8px', title: n === 1 ? 'Cancel the one task of this goal that has not run yet. Running ones finish.' : `Cancel the ${n} tasks of this goal that have not run yet or are blocked. Running ones finish.`, onclick: async (e) => {
    e.currentTarget.disabled = true;
    const done = await each('cancel', rest);
    if (done.length) toast(done.length === 1 ? 'Cancelled 1 task' : `Cancelled ${done.length} tasks`, false, { label: 'Undo', icon: 'undo', run: () => void each('retry', done).then((back) => back.length && toast(back.length === 1 ? 'Back in the queue' : `${back.length} tasks back in the queue`)) });
  } }, ico('cancelled', '', 14), n === 1 ? 'Cancel the rest' : `Cancel the rest (${n})`);
}

// Jump to the Tasks tab with a filter applied. Every count in the UI should lead somewhere through this.
export function showTasks(filter, repo = '', since = 0) {
  view.filter = filter;
  view.q = '';
  view.repo = repo;
  view.since = since ? String(since) : '';
  if (location.hash === '#tasks') render(true);
  else location.hash = '#tasks';
}

export function kpi(label, value, cls = '', onclick = null) {
  const el = h('div', { class: onclick ? 'kpi click' : 'kpi', ...(onclick ? { role: 'button', tabindex: '0', title: `Show ${label}` } : {}) }, h('b', { class: cls }, String(value)), h('span', null, label));
  if (onclick) {
    el.onclick = onclick;
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onclick(); } };
  }
  return el;
}
// Sort control shared by Tasks and Ideas. Newest first by default.
const SORTS = {
  tasks: [['new', 'Newest first', (a, b) => b.created - a.created], ['updated', 'Recently updated', (a, b) => b.updated - a.updated], ['old', 'Oldest first', (a, b) => a.created - b.created], ['priority', 'Priority', (a, b) => a.priority - b.priority || b.created - a.created]],
  ideas: [['new', 'Newest first', (a, b) => b.created - a.created], ['old', 'Oldest first', (a, b) => a.created - b.created], ['score', 'Highest score', (a, b) => (b.score ?? -99) - (a.score ?? -99) || b.created - a.created]],
};
// The order rides in the address (#tasks?sort=old, see lib/listurl.js) so a shared link shows the same list. The last
// choice in this browser is the default for a list opened without one, and is copied into the view so a link carries it.
const SORT_FIELD = { tasks: 'sortTasks', ideas: 'sortIdeas' };
const sortKey = (k) => {
  if (!view[SORT_FIELD[k]]) {
    try { view[SORT_FIELD[k]] = localStorage.getItem('sort:' + k) || ''; } catch { /* storage blocked */ }
    if (view[SORT_FIELD[k]] && view.name === k) syncUrl(); // the address was written before this was known
  }
  return view[SORT_FIELD[k]] || 'new';
};
export const sortFn = (k) => (SORTS[k].find((x) => x[0] === sortKey(k)) || SORTS[k][0])[2];
export const sortPicker = (k) => h('select', { class: 'repo-pick', 'aria-label': 'Sort', title: 'Sort order', onchange: (e) => { view[SORT_FIELD[k]] = e.target.value; try { localStorage.setItem('sort:' + k, e.target.value); } catch {} render(true); } },
  SORTS[k].map(([v, label]) => h('option', { value: v, selected: sortKey(k) === v }, label)));
