// @ts-check
// Tick boxes on the Tasks list for Queued and Blocked, so ten tasks take one action instead of ten.
// Cancelling a queued task is undone by retrying it, so the bar offers Undo instead of asking first.
import { taskRow } from '../components.js';
import { api } from '../lib/api.js';
import { toast } from '../lib/dialog.js';
import { h, ico } from '../lib/dom.js';
import { render } from '../shell/render.js';
import { S, engineName } from '../state.js';

// Kept at module level so a selection survives the list being rebuilt by runner updates.
const PICK = { ids: /** @type {Set<string>} */ (new Set()), last: '', busy: false, filter: '' };

/** Which filters get tick boxes: the ones where acting on many at once is common. */
export const pickable = (/** @type {string} */ f) => f === 'queued' || f === 'blocked';

/** Run one action on each task in turn; returns the ones that worked. @param {string} op @param {any[]} list @param {object} [body] */
async function each(op, list, body = {}) {
  const done = [];
  const failed = [];
  for (const t of list) {
    try { await api(`/api/tasks/${t.id}/${op}`, body); done.push(t); } catch (e) { failed.push(`${t.id}: ${e.message}`); }
  }
  if (failed.length) toast(`Failed for ${failed.length} of ${list.length}: ${failed[0]}`, true);
  return done;
}

/** @param {string} op @param {any[]} list */
async function act(op, list) {
  if (!list.length || PICK.busy) return;
  // A task whose project is gone can never be retried: leave it out and say so, instead of a refusal per task.
  const gone = op === 'retry' && S.repos ? list.filter((t) => !S.repos.some((r) => r.name === t.repo)) : [];
  if (gone.length) {
    list = list.filter((t) => !gone.includes(t));
    toast(gone.length === 1 ? `Skipped 1 task: ${gone[0].repo} is no longer on disk. Cancel it instead.` : `Skipped ${gone.length} tasks whose project is no longer on disk. Cancel them instead.`);
    if (!list.length) return;
  }
  PICK.busy = true;
  render(true);
  const done = await each(op, list);
  done.forEach((t) => PICK.ids.delete(t.id));
  PICK.busy = false;
  render(true);
  if (!done.length) return;
  const n = done.length;
  if (op === 'cancel') toast(n === 1 ? 'Cancelled 1 task' : `Cancelled ${n} tasks`, false, { label: 'Undo', icon: 'undo', run: () => void each('retry', done).then((back) => back.length && toast(back.length === 1 ? 'Back in the queue' : `${back.length} tasks back in the queue`)) });
  else toast(n === 1 ? 'Queued again' : `Queued ${n} tasks again`);
}

/**
 * Hand the ticked tasks to another engine: a queued one takes it on its next turn, a blocked one is retried on it.
 * When every engine is out (a usage cap), this is how waiting work moves to one that still runs, such as a local model.
 * @param {string} engine @param {any[]} list
 */
async function moveTo(engine, list) {
  if (!list.length || PICK.busy) return;
  PICK.busy = true;
  render(true);
  const done = await each('apply', list, { type: 'retry_with_engine', value: engine });
  done.forEach((t) => PICK.ids.delete(t.id));
  PICK.busy = false;
  render(true);
  if (done.length) toast(done.length === 1 ? `Moved 1 task to ${engineName(engine)}` : `Moved ${done.length} tasks to ${engineName(engine)}`);
}

/**
 * The rows of a Queued or Blocked list with tick boxes, and a bar above them. Shift-click ticks a range.
 * @param {any[]} shown the rows on screen, in order @param {string} f the filter
 * @param {any[]} [every] every task the filter matches, when more than the rows on screen
 */
export function pickRows(shown, f, every = shown) {
  if (PICK.filter !== f) (PICK.ids.clear(), (PICK.last = ''), (PICK.filter = f));
  const ids = shown.map((t) => t.id);
  const allIds = every.map((t) => t.id);
  for (const id of PICK.ids) if (!allIds.includes(id)) PICK.ids.delete(id); // started, finished or filtered out since
  const picked = () => every.filter((t) => PICK.ids.has(t.id));
  const toggle = (/** @type {string} */ id) => (/** @type {MouseEvent} */ e) => {
    const on = !PICK.ids.has(id);
    const range = e.shiftKey && PICK.last && PICK.last !== id && ids.includes(PICK.last) ? ids.slice(Math.min(ids.indexOf(PICK.last), ids.indexOf(id)), Math.max(ids.indexOf(PICK.last), ids.indexOf(id)) + 1) : [id];
    range.forEach((x) => (on ? PICK.ids.add(x) : PICK.ids.delete(x)));
    PICK.last = id;
    paint();
  };
  const rows = shown.map((t) => taskRow(t, true, { on: PICK.ids.has(t.id), toggle: toggle(t.id) }, f === 'blocked'));
  const all = h('input', { type: 'checkbox', 'aria-label': 'Select all shown tasks', onclick: (/** @type {any} */ e) => { e.stopPropagation(); setAll(e.target.checked); } });
  const allLabel = h('span', { class: 'pick-n' });
  const acts = h('div', { class: 'pick-acts' });
  const bar = h('div', { class: 'pick-bar', role: 'toolbar', 'aria-label': 'Act on the selected tasks' }, h('label', { class: 'pick-all', title: 'Select all or none' }, h('span', { class: 'row-pick' }, all), allLabel), acts);
  const setAll = (/** @type {boolean} */ on) => { ids.forEach((x) => (on ? PICK.ids.add(x) : PICK.ids.delete(x))); PICK.last = ''; paint(); };
  // Repaint ticks and bar in place: rebuilding the view would lose focus and scroll.
  function paint() {
    const n = PICK.ids.size;
    rows.forEach((r, i) => { const on = PICK.ids.has(ids[i]); r.classList.toggle('picked', on); const b = r.querySelector('.row-pick input'); if (b) /** @type {HTMLInputElement} */ (b).checked = on; });
    const onScreen = ids.filter((x) => PICK.ids.has(x)).length;
    all.checked = n > 0 && onScreen === ids.length;
    all.indeterminate = n > 0 && onScreen < ids.length;
    // The list shows the first rows only: say how many match in all, and offer to take every one of them.
    allLabel.replaceChildren(...[n ? `${n} of ${allIds.length} selected` : 'Select all',
      n && onScreen === ids.length && n < allIds.length ? h('button', { type: 'button', class: 'linkish sm', onclick: (/** @type {MouseEvent} */ e) => { e.preventDefault(); e.stopPropagation(); allIds.forEach((x) => PICK.ids.add(x)); paint(); } }, `Select all ${allIds.length}`) : null].filter(Boolean));
    bar.classList.toggle('on', n > 0);
    const dis = PICK.busy || null;
    acts.replaceChildren(...(n
      ? [
        f === 'blocked' ? h('button', { type: 'button', class: 'btn sm primary', disabled: dis, title: 'Queue the selected tasks again, unchanged', onclick: () => act('retry', picked()) }, ico('undo', '', 14), `Retry ${n}`) : null,
        engineMenu(dis, picked),
        h('button', { type: 'button', class: 'btn sm danger', disabled: dis, title: 'Cancel the selected tasks. Undo puts them back in the queue.', onclick: () => act('cancel', picked()) }, ico('cancelled', '', 14), PICK.busy ? 'Working…' : `Cancel ${n}`),
        h('button', { type: 'button', class: 'btn sm', disabled: dis, title: 'Untick every task (Esc)', onclick: () => setAll(false) }, ico('close', '', 14), 'Deselect'),
      ].filter(Boolean)
      : [h('span', { class: 'muted sm pick-hint' }, 'Tick tasks to act on several at once. Shift-click selects a range.')]));
  }
  paint();
  return h('div', { class: 'box pick-list', onkeydown: (/** @type {KeyboardEvent} */ e) => { if (e.key === 'Escape' && PICK.ids.size) { e.stopPropagation(); setAll(false); } } }, bar, rows);
}

/** A select of the engines that can take work now; picking one moves the ticked tasks there. Nothing when none is ready. */
function engineMenu(/** @type {true | null} */ dis, /** @type {() => any[]} */ picked) {
  const ready = (S.engines || []).filter((e) => e.ready);
  if (S.hosted || !ready.length) return null;
  return h('select', { class: 'sm', disabled: dis, 'aria-label': 'Move the selected tasks to another engine', title: 'Move the selected tasks to another engine',
    onchange: (/** @type {any} */ e) => { const v = e.target.value; e.target.value = ''; if (v) void moveTo(v, picked()); } },
  h('option', { value: '' }, 'Move to…'), ready.map((e) => h('option', { value: e.name }, engineName(e.name))));
}
