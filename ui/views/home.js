// @ts-check
// The Overview tab.
import { goalCard, repoTag, showTasks, taskRow } from '../components.js';
import { api } from '../lib/api.js';
import { awaySummary, dismissAway } from '../lib/away.js';
import { copyText } from '../lib/clipboard.js';
import { askDialog, toast } from '../lib/dialog.js';
import { h, ico, pressable } from '../lib/dom.js';
import { emptyState } from '../lib/empty.js';
import { when } from '../lib/format.js';
import { openTask } from '../panels/drawer.js';
import { render } from '../shell/render.js';
import { setSwitch } from './projects/switches.js';
import { S, byNew, mergeFailed, openKeys } from '../state.js';

// ───────── views ─────────
/**
 * One line saying what the runner is doing, so Home answers "is anything happening?" at a glance.
 * Tasks waiting for approval never start on their own, so they are counted apart from the queue, with a way to approve.
 * @param {any[]} run @param {any[]} queued queued and inbox tasks @param {{ project?: string, paused?: boolean, blocked?: number }} [opts]
 */
export function statusLine(run, queued, { project = '', paused = false, blocked = 0 } = {}) {
  const ready = queued.filter((t) => t.status !== 'inbox');
  const inbox = queued.length - ready.length;
  const approve = inbox ? h('a', { href: '#tasks', onclick: () => showTasks('queued', project) }, inbox === 1 ? '1 waiting for your approval' : `${inbox} waiting for your approval`) : null;
  const idle = !run.length;
  const text = S.computer.paused ? 'Paused. Press Resume to continue.'
    : paused ? ['Paused for this project. ', S.hosted ? null : h('button', { type: 'button', class: 'btn sm', onclick: () => setSwitch(project, 'run', true) }, 'Resume this project')]
    : run.length ? [`${run.length} working${ready.length ? ` · ${ready.length} queued` : ''}`, approve ? [' · ', approve] : null]
    : S.computer.waiting && ready.length ? [S.computer.waiting.text, S.computer.waiting.until ? [' Back ', when(S.computer.waiting.until, 'in'), '.'] : null, ' ', h('a', { href: '#providers' }, 'Open Providers')]
    : ready.length ? [ready.length === 1 ? 'Starting the queued task…' : `Starting the next of ${ready.length} queued tasks…`, approve ? [' ', approve] : null]
    : approve ? ['Nothing starts until you approve: ', approve]
    : blocked ? (blocked === 1 ? 'Idle: 1 task needs you below.' : `Idle: ${blocked} tasks need you below.`)
    : 'Idle. Describe a change above to get started.';
  const today = S.stats.delivered24h;
  return h('div', { class: 'feed-status' },
    h('span', { class: `dot ${S.computer.paused || paused ? '' : idle ? '' : 'ok'}`, 'aria-hidden': 'true' }),
    h('span', { class: 'grow' }, text),
    // A rolling 24 hours (not since midnight): say so, and open exactly those.
    today && !project ? h('a', { class: 'muted sm', href: '#tasks', onclick: (e) => { e.preventDefault(); showTasks('done', '', Date.now() - 864e5); } }, `${today} delivered in 24h`) : null);
}

/** A feed section: a heading with a count, then rows. Nothing is drawn for an empty section. */
// The "N more" line opens the full list on Tasks (the filter named like the icon: running or queued), for one project when given.
export function feedSection(title, icon, cls, list, { more = null, max = 8, repo = '' } = {}) {
  if (!list.length) return null;
  return [
    h('h2', { class: cls }, ico(icon, cls === 's-running' ? 'spin' : ''), title, h('span', { class: 'cnt' }, list.length), more),
    h('div', { class: 'box' }, list.slice(0, max).map((t) => taskRow(t))),
    list.length > max ? h('div', { class: 'feed-more sm' }, h('a', { href: '#tasks', onclick: (e) => { e.preventDefault(); showTasks(icon, repo); } }, `${list.length - max} more`)) : null,
  ].filter(Boolean);
}

export function homeView() {
  const run = S.tasks.filter((t) => t.status === 'running');
  const blocked = S.tasks.filter((t) => t.status === 'blocked');
  // "Up next" in the order the runner takes them (the server sends it); tasks waiting for approval come after, newest first.
  const rank = new Map((S.upNext || []).map((id, i) => [id, i]));
  const place = (t) => (t.status === 'inbox' ? Infinity : rank.get(t.id) ?? rank.size);
  const queued = S.tasks.filter((t) => t.status === 'queued' || t.status === 'inbox').sort((a, b) => place(a) - place(b) || byNew(a, b));
  // Delivered to a branch or PR, but the merge you asked for failed: that still needs you, so it sits with the blocked ones.
  const unmerged = S.tasks.filter(mergeFailed).sort(byNew);
  const delivered = S.tasks.filter((t) => t.status === 'delivered' && !mergeFailed(t)).sort(byNew).slice(0, 10);
  const shots = delivered.filter((t) => t.evidence?.length).slice(0, 4);
  const rest = delivered.filter((t) => !shots.includes(t));
  const frag = h('div', { class: 'feed' });
  const away = awayCard(); // coming back after a while: what changed comes first
  if (away) frag.append(away);
  frag.append(statusLine(run, queued, { blocked: blocked.length + unmerged.length }));
  if (blocked.length) frag.append(...attention(blocked.sort(byNew)));
  if (unmerged.length) frag.append(h('h2', { class: 's-blocked', id: 'home-unmerged' }, ico('blocked'), 'Could not merge', h('span', { class: 'cnt' }, unmerged.length)), h('div', { class: 'box' }, unmerged.map((t) => taskRow(t))));
  frag.append(...(feedSection('Working now', 'running', 's-running', run) || []));
  frag.append(...(feedSection('Up next', 'queued', '', queued, { max: 5, more: h('a', { class: 'sm feed-all', href: '#tasks', onclick: () => showTasks('queued') }, 'All tasks') }) || []));
  if (S.goals.length) frag.append(h('h2', null, 'Goals', h('span', { class: 'cnt' }, S.goals.length)), h('div', { class: 'stack' }, S.goals.map(goalCard)));
  if (delivered.length) {
    frag.append(h('h2', { class: 's-delivered' }, ico('delivered', 's-delivered'), 'Delivered', h('a', { class: 'sm feed-all', href: '#tasks', onclick: () => showTasks('done') }, 'All done')));
    if (shots.length)
      frag.append(h('div', { class: 'shots' }, shots.map((t) => h('div', { class: 'card', 'data-task': t.id, ...pressable(() => openTask(t.id)) }, h('img', { src: `evidence/${t.evidence.at(-1)}`, alt: `Screenshot for ${t.title}`, loading: 'lazy' }), h('div', { class: 'cb' }, h('div', { class: 'title' }, repoTag(t.repo), ' ', t.title), h('div', { class: 'meta' }, when(t.updated), ' · ', t.note || ''))))));
    if (rest.length) frag.append(h('div', { class: 'box', style: shots.length ? 'margin-top:12px' : '' }, rest.map((t) => taskRow(t))));
  } else if (!run.length && !queued.length && !blocked.length && !unmerged.length) frag.append(emptyState({ icon: 'delivered', title: 'Nothing yet', text: 'Finished changes appear here, with screenshots when there are any.', boxed: true }));
  frag.append(h('div', { class: 'feed-links' }, h('a', { href: '#activity' }, 'Activity'), h('a', { href: '#tasks' }, 'All tasks'), h('a', { href: '#ideas' }, `Ideas (${S.ideas.filter((i) => !i.vetoed && i.status === 'debating').length})`), h('a', { href: '#branches' }, 'Branches'), h('a', { href: '#team' }, 'Agents')));
  return frag;
}

/** The first thing you see when you come back after a while: what landed and what got stuck while you were away. */
function awayCard() {
  const a = awaySummary(S.tasks);
  if (!a) return null;
  return h('div', { class: 'away', role: 'status' },
    ico('history', '', 16),
    h('span', { class: 'grow' }, h('span', null, 'Since you last looked'), ' ', when(a.at)),
    a.delivered ? h('button', { type: 'button', class: 'kchip', onclick: () => showTasks('done', '', a.at) }, `${a.delivered} delivered`) : null,
    a.blocked ? h('button', { type: 'button', class: 'kchip attn', onclick: () => showTasks('blocked', '', a.at) }, `${a.blocked} waiting for you`) : null,
    a.failing ? h('button', { type: 'button', class: 'kchip attn', title: 'Their engine failed and they went back in the queue. Open one to move it to another engine.', onclick: () => showTasks('queued') }, a.failing === 1 ? '1 task kept failing' : `${a.failing} tasks kept failing`) : null,
    a.unmerged ? h('button', { type: 'button', class: 'kchip attn', onclick: () => document.getElementById('home-unmerged')?.scrollIntoView({ block: 'start' }) }, `${a.unmerged} could not merge`) : null,
    h('button', { type: 'button', class: 'btn sm icon', title: 'Dismiss', 'aria-label': 'Dismiss', onclick: () => { dismissAway(); render(true); } }, ico('close', '', 14)));
}

// ───────── Needs your attention: batch selection ─────────
// Which blocked tasks are ticked, and the last one clicked (the anchor for a shift-click range). Kept at module level so
// a selection survives the view being rebuilt by runner updates.
const PICK = { ids: /** @type {Set<string>} */ (new Set()), last: '', busy: '' };

/** The heading and the list of blocked tasks. With two or more, each row gets a tick box and the list a bar to act on the ticked ones. */
export function attention(blocked) {
  for (const id of PICK.ids) if (!blocked.some((t) => t.id === id)) PICK.ids.delete(id); // retried, cancelled or unblocked since
  if (!blocked.some((t) => t.id === PICK.last)) PICK.last = '';
  const many = blocked.length > 1;
  const allGone = !!S.repos && blocked.every((t) => !S.repos.some((r) => r.name === t.repo)); // nothing to retry: the projects are gone
  const retryAll = many ? h('button', { class: `btn sm ${allGone ? 'danger' : 'primary'}`, style: 'margin-left:auto', type: 'button', disabled: !!PICK.busy || null, onclick: () => run(allGone ? 'cancel' : 'retry', blocked) }, ico(allGone ? 'cancelled' : 'undo', '', 14), allGone ? 'Cancel all' : 'Retry all') : null;
  const head = h('h2', { class: 's-blocked' }, ico('blocked'), 'Needs your attention', retryAll);
  if (!many || S.hosted) return [head, h('div', { class: 'box' }, blocked.map((t) => taskRow(t, true, null, true)))]; // the hosted copy refuses every change
  const ids = blocked.map((t) => t.id);
  const picked = () => blocked.filter((t) => PICK.ids.has(t.id));
  const toggle = (id) => (/** @type {MouseEvent} */ e) => {
    const on = !PICK.ids.has(id);
    // Shift-click ticks (or unticks) everything between the last row clicked and this one, like a file list.
    const range = e.shiftKey && PICK.last && PICK.last !== id ? ids.slice(Math.min(ids.indexOf(PICK.last), ids.indexOf(id)), Math.max(ids.indexOf(PICK.last), ids.indexOf(id)) + 1) : [id];
    range.forEach((x) => (on ? PICK.ids.add(x) : PICK.ids.delete(x)));
    PICK.last = id;
    paint();
  };
  const rows = blocked.map((t) => taskRow(t, true, { on: PICK.ids.has(t.id), toggle: toggle(t.id) }, true));
  const groups = groupByCause(blocked, rows);
  const all = h('input', { type: 'checkbox', 'aria-label': 'Select all tasks that need you', onclick: (e) => { e.stopPropagation(); setAll(e.target.checked); } });
  const allLabel = h('span', { class: 'pick-n' });
  const acts = h('div', { class: 'pick-acts' });
  const bar = h('div', { class: 'pick-bar', role: 'toolbar', 'aria-label': 'Act on the selected tasks' },
    h('label', { class: 'pick-all', title: 'Select all or none' }, h('span', { class: 'row-pick' }, all), allLabel), acts);
  const setAll = (on) => { ids.forEach((x) => (on ? PICK.ids.add(x) : PICK.ids.delete(x))); PICK.last = ''; paint(); };
  const box = h('div', { class: 'box pick-list', onkeydown: (e) => { if (e.key === 'Escape' && PICK.ids.size) { e.stopPropagation(); setAll(false); } } }, bar, groups);
  // Repaint the ticks and the bar in place: rebuilding the view would lose focus and scroll.
  function paint() {
    const n = PICK.ids.size;
    rows.forEach((r, i) => { const on = PICK.ids.has(ids[i]); r.classList.toggle('picked', on); const b = r.querySelector('.row-pick input'); if (b) b.checked = on; });
    all.checked = n > 0 && n === ids.length;
    all.indeterminate = n > 0 && n < ids.length;
    allLabel.textContent = n ? `${n} of ${ids.length} selected` : 'Select all';
    bar.classList.toggle('on', n > 0);
    const busy = !!PICK.busy;
    retryAll && (retryAll.disabled = busy);
    acts.replaceChildren(...(n
      ? [
        h('button', { type: 'button', class: 'btn sm primary', disabled: busy || null, title: 'Queue the selected tasks again, unchanged', onclick: () => run('retry', picked()) }, ico('undo', '', 14), PICK.busy === 'retry' ? 'Retrying…' : `Retry ${n}`),
        h('button', { type: 'button', class: 'btn sm danger', disabled: busy || null, title: 'Cancel the selected tasks. You can retry a cancelled task later.', onclick: () => run('cancel', picked()) }, ico('cancelled', '', 14), PICK.busy === 'cancel' ? 'Cancelling…' : `Cancel ${n}`),
        h('button', { type: 'button', class: 'btn sm', disabled: busy || null, title: 'Copy the selected task IDs, one per line', onclick: async () => toast(await copyText(picked().map((t) => t.id).join('\n')) ? (n === 1 ? 'Copied 1 task ID' : `Copied ${n} task IDs`) : 'Copy failed', false) }, ico('copy', '', 14), 'Copy IDs'),
        h('button', { type: 'button', class: 'btn sm', disabled: busy || null, title: 'Untick every task (Esc)', onclick: () => setAll(false) }, ico('close', '', 14), 'Deselect'),
      ]
      : [h('span', { class: 'muted sm pick-hint' }, 'Tick tasks to retry, cancel or copy several at once. Shift-click selects a range.')]));
  }
  paint();
  return [head, box];
}

/** Group the blocked rows by what they need from you, biggest group first. Causes that hit one task each share a last group. */
function groupByCause(blocked, rows) {
  const rowOf = new Map(blocked.map((t, i) => [t.id, rows[i]]));
  const by = new Map();
  for (const t of blocked) {
    const k = t.ask?.to || 'look at what went wrong';
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(t);
  }
  const shared = [...by].filter(([, l]) => l.length > 1).sort((a, b) => b[1].length - a[1].length);
  const single = [...by.values()].filter((l) => l.length === 1).flat();
  if (!shared.length) return rows;
  const sets = shared.map(([k, l]) => [k[0].toUpperCase() + k.slice(1), l]);
  if (single.length) sets.push(['Each needs its own fix', single]);
  return sets.map(([label, list]) => causeGroup(label, list, rowOf, sets.length === 1));
}

function causeGroup(label, list, rowOf, only) {
  const key = `blk:${label}`;
  const d = h('details', { class: 'blk-group', 'data-k': key, open: only || openKeys.has(key) },
    h('summary', { class: 'box-h' }, ico('chev', 'chev'), h('span', { class: 'grow', style: 'font-weight:600;overflow-wrap:anywhere' }, label), h('span', { class: 'cnt' }, list.length),
      S.hosted ? null : h('button', { type: 'button', class: 'btn sm', onclick: (e) => { e.preventDefault(); e.stopPropagation(); run('retry', list); } }, ico('undo', '', 14), `Retry ${list.length}`)),
    list.map((t) => rowOf.get(t.id)));
  d.addEventListener('toggle', () => (d.open ? openKeys.add(key) : openKeys.delete(key)));
  return d;
}

/** Retry or cancel a list of blocked tasks, one request at a time like Retry all, then say how it went. */
async function run(op, list) {
  if (!list.length || PICK.busy) return;
  // A task whose project is gone can never be retried: leave it out and say so, instead of a raw refusal per task.
  const gone = op === 'retry' && S.repos ? list.filter((t) => !S.repos.some((r) => r.name === t.repo)) : [];
  if (gone.length) {
    list = list.filter((t) => !gone.includes(t));
    toast(gone.length === 1 ? `Skipped 1 task: ${gone[0].repo} is no longer on disk. Cancel it instead.` : `Skipped ${gone.length} tasks whose project is no longer on disk. Cancel them instead.`);
    if (!list.length) return;
  }
  const n = list.length;
  if (op === 'cancel' && n > 1 && !(await askDialog({
    title: `Cancel ${n} tasks?`, icon: 'cancelled', tone: 'danger', items: list.map((t) => `${t.repo}: ${t.title}`), itemsLabel: `Applies to ${n} tasks`,
    message: 'They stop waiting for you and move to Cancelled.', note: 'Nothing they changed is deleted, and you can retry a cancelled task later.',
    confirmLabel: `Cancel ${n} tasks`, cancelLabel: 'Keep them',
  }))) return;
  if (op === 'retry' && n > 1) {
    // Retrying is cheap to click and costly to run, so say how many, and how many already failed again and again.
    const stubborn = list.filter((t) => t.attempts.length >= 5).length;
    if (!(await askDialog({
      title: `Retry ${n} tasks?`, icon: 'undo', items: list.map((t) => `${t.repo}: ${t.title}`), itemsLabel: `Applies to ${n} tasks`,
      message: 'They go back in the queue, unchanged.', note: stubborn ? `${stubborn} of them already failed 5 times or more, so they will probably fail the same way.` : '',
      confirmLabel: `Retry ${n} tasks`, confirmIcon: 'undo', cancelLabel: 'Not now',
    }))) return;
  }
  PICK.busy = op;
  render(true);
  const failed = [];
  for (const t of list) {
    try { await api(`/api/tasks/${t.id}/${op}`, {}); PICK.ids.delete(t.id); } catch (e) { failed.push(`"${t.title}": ${e.message}`); }
  }
  PICK.busy = '';
  render(true);
  const ok = n - failed.length;
  if (ok) toast(op === 'retry' ? (ok === 1 ? 'Queued again' : `Queued ${ok} tasks again`) : ok === 1 ? 'Cancelled' : `Cancelled ${ok} tasks`);
  if (failed.length) toast(`${failed.length} of ${n} could not be ${op === 'retry' ? 'retried' : 'cancelled'}. ${failed[0]}`, true);
}
