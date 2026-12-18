// @ts-check
// Spinners, progress bars and time estimates for running attempts, and the busy() button wrapper.
import { $, h } from './dom.js';
import { fmtDur } from './format.js';
import { drawerId, openTask } from '../panels/drawer.js';
import { S, task } from '../state.js';

// ───────── spinners, progress and timing ─────────
/** A small spinning ring. Shown wherever work is in flight, so nothing looks frozen. */
export function spinner(size = 14, label = 'Working') {
  return h('span', { class: 'spinner', role: 'status', 'aria-label': label, style: `width:${size}px;height:${size}px` });
}
/** Average duration of a stage on this computer, or null when none has finished yet. */
const stageAvg = (key) => S?.timing?.[key]?.avgMs ?? null;

/**
 * Where an attempt stands. Time already spent is measured; time still to come is the average of
 * earlier finished stages with the same key. `known` stays false until there is history to use.
 */
function analyse(a) {
  const now = Date.now();
  const rows = (a.steps || []).map((s) => ({ s, est: stageAvg(s.key), dur: s.startedAt ? (s.endedAt ?? now) - s.startedAt : 0 }));
  let spent = 0, left = 0, known = true, over = false, got = 0, live = 0, n = 0;
  for (const { s, est, dur } of rows) {
    if (s.state === 'skipped') continue;
    n++;
    if (s.state === 'done') { spent += dur; got++; }
    else if (s.state === 'running') {
      spent += dur;
      live++;
      if (est == null) known = false;
      else if (dur > est) over = true;
      else left += est - dur;
    } else if (s.state === 'pending') {
      if (est == null) known = false;
      else left += est;
    }
  }
  const total = spent + left;
  const share = known && total > 0 ? spent / total : n ? (got + live / 2) / n : 0;
  return { rows, spent, left: known ? left : null, known, over, elapsed: now - a.startedAt, pct: Math.min(a.endedAt ? 1 : 0.97, share) };
}
/** A bar whose estimate ran out sweeps quickly left to right instead of sitting near the end, so you can see it is still working.
 *  The sweep's start is tied to the clock, so a bar that is rebuilt every second keeps one steady rhythm. */
export const OVER_MS = 900;
export const overDelay = () => `animation-delay:-${Date.now() % OVER_MS}ms`;
const ETA_HELP = 'Estimates are the average of earlier finished stages on this computer. The first runs of a stage have no estimate.';
/** The bar and its line of numbers for one running attempt. Re-rendered every second by tickLive(). */
function progressLine(t, a) {
  const p = analyse(a);
  const eta = !p.known ? 'estimating…' : p.over ? 'longer than usual' : p.left > 0 ? `about ${fmtDur(p.left)} left` : 'finishing';
  return h('div', { class: 'pline', 'data-live': `bar|${t.id}|${a.n}`, title: `${Math.round(p.pct * 100)}% done. ${ETA_HELP} Click for every stage.`, onclick: (e) => { e.stopPropagation(); if (drawerId === t.id) $('#ptree')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); else openTask(t.id); } },
    h('div', { class: `bar${p.over ? ' over' : ''}` }, h('i', { style: p.over ? overDelay() : `width:${Math.round(p.pct * 100)}%` })),
    h('span', { class: 'muted sm nowrap' }, `${Math.round(p.pct * 100)}% · `, h('span', { 'data-t': a.startedAt, 'data-m': 'elapsed' }, fmtDur(p.elapsed)), ' elapsed · ', eta));
}
/** Keeps the live bars moving without a server push. */
function tickLive() {
  for (const el of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-live]'))) {
    const [kind, id, n] = el.dataset.live.split('|');
    const t = task(id);
    if (!t) continue;
    if (kind === 'bar') {
      const a = t.attempts.find((x) => x.n === +n);
      if (a && !a.endedAt) el.replaceWith(progressLine(t, a));
    }
  }
}
setInterval(tickLive, 1000);

/** Disable a button and show a spinner on it until the action finishes. */
export async function busy(btn, fn) {
  if (!btn || btn.dataset.busy) return;
  btn.dataset.busy = '1';
  btn.disabled = true;
  const sp = spinner(12, 'Working');
  btn.prepend(sp, ' ');
  // Some actions (merge, opening a pull request) take a minute; after a while, say it is still going rather than look stuck.
  const still = h('span', { class: 'muted sm still', role: 'status' }, 'Still working…');
  const later = setTimeout(() => btn.after(still), 15000);
  try {
    return await fn();
  } finally {
    clearTimeout(later);
    still.remove();
    delete btn.dataset.busy;
    sp.remove();
    btn.disabled = false;
  }
}

// Buttons in views that are rebuilt on every update (the task panel) cannot keep their own busy state: the button is
// replaced a second later. Their state lives here, by key, and each rebuild draws it again.
const RUNNING = new Map(); // key -> when it started
/**
 * A button that runs `run` once at a time, shows a spinner while it runs (and "Still working…" after 15 s), and
 * survives the view being rebuilt. `repaint` redraws the view when it starts and ends.
 * @param {string} key @param {Record<string, any>} attrs @param {any} label @param {() => Promise<any>} run @param {() => void} repaint
 */
export function busyButton(key, attrs, label, run, repaint) {
  const at = RUNNING.get(key);
  const onclick = async () => {
    if (RUNNING.has(key)) return;
    RUNNING.set(key, Date.now());
    repaint();
    const later = setTimeout(repaint, 15100); // nothing else may redraw while it waits
    try { await run(); } finally { clearTimeout(later); RUNNING.delete(key); repaint(); }
  };
  return h('button', { type: 'button', ...attrs, disabled: at ? true : attrs.disabled, onclick },
    at ? [spinner(12, 'Working'), ' '] : null,
    at && Date.now() - at > 15000 ? h('span', { role: 'status' }, 'Still working…') : label);
}
