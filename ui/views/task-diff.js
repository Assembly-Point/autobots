// @ts-check
// The Changes part of the task panel: the diff of a delivered task's branch, per file and folded, and a drafted pull request text.
import { busyButton } from '../lib/progress.js';
import { renderDrawer } from '../panels/drawer.js';
import { api } from '../lib/api.js';
import { copyBtn } from '../lib/clipboard.js';
import { act } from '../lib/dialog.js';
import { h } from '../lib/dom.js';
import { S } from '../state.js';

/** @type {Map<string, { key: string, data?: any, error?: string, loading?: boolean }>} */
const diffs = new Map();
/** @type {Map<string, { busy?: boolean, error?: string, text?: any }>} */
const prTexts = new Map();

/** Fetch the diff once per task change, and only while the Changes part is open. `refresh` redraws the panel. */
function ensureDiff(t, refresh) {
  const key = String(t.updated);
  const st = diffs.get(t.id) || { key: '' };
  if (st.key === key || st.loading) return;
  diffs.set(t.id, { ...st, loading: true });
  api(`/api/tasks/${encodeURIComponent(t.id)}/diff`).then(
    (data) => diffs.set(t.id, { key, data }),
    // Kept on a failure so live updates do not retry in a loop; Try again clears it.
    (e) => diffs.set(t.id, { key, error: String(e?.message || e) }),
  ).finally(refresh);
}

/** A short summary for the folded line, from what is already loaded. */
export function diffMeta(t) {
  const d = diffs.get(t.id)?.data;
  if (!d) return null;
  return d.files.length ? `${d.files.length} file${d.files.length > 1 ? 's' : ''} · +${d.additions} −${d.deletions}` : 'no changes';
}

/** Colour one patch line: additions green, deletions red, hunk headers in the accent colour. */
function lineStyle(line) {
  if (line.startsWith('@@')) return 'color:var(--accent)';
  if (line.startsWith('+')) return 'background:rgba(46,160,67,.18)';
  if (line.startsWith('-')) return 'background:rgba(248,81,73,.16)';
  return 'color:var(--muted)';
}

/** One file: a folded row with its counts, opening to the coloured patch. */
const SHOW_LINES = 2000;
/** The coloured lines of one patch, the first SHOW_LINES of them until you ask for the rest. */
function patchView(f) {
  const lines = f.patch.split('\n');
  const pre = h('pre', { class: 'log mono', style: 'max-height:420px;overflow:auto;margin:6px 0;white-space:pre' });
  const fill = (n) => pre.replaceChildren(...lines.slice(0, n).map((line) => h('div', { style: lineStyle(line) }, line || ' ')),
    n < lines.length ? h('button', { type: 'button', class: 'btn sm', onclick: () => fill(lines.length) }, h('span', null, 'Show all'), ' ', h('span', null, String(lines.length)), ' ', h('span', null, 'lines')) : null,
    f.truncated ? h('div', { class: 'muted sm' }, 'Patch cut for size.') : null);
  fill(SHOW_LINES);
  return pre;
}
/** One file: a folded row with its counts. Its patch is built when the fold first opens: a big change has thousands of lines. */
function fileBlock(f) {
  const inner = h('div', { class: 'dfold-b' });
  const d = h('details', { class: 'dfold', ontoggle: () => {
    if (!d.open || inner.firstChild) return;
    inner.append(f.patch ? patchView(f) : h('div', { class: 'muted sm' }, f.status === 'binary' ? 'Binary file, no preview.' : 'Patch left out for size.'));
  } },
    h('summary', { class: 'mono sm' }, h('span', { style: 'word-break:break-all' }, f.path), ' ', h('span', { class: 's-delivered' }, `+${f.additions}`), ' ', h('span', { class: 's-blocked' }, `−${f.deletions}`), f.status !== 'modified' ? h('span', { class: 'muted' }, ` ${f.status}`) : null),
    inner);
  return d;
}

/** The list of changed files, or why there is none. */
export function diffBody(t, refresh) {
  ensureDiff(t, refresh);
  const st = diffs.get(t.id);
  if (st?.error && !st.loading) return h('div', { class: 's-blocked sm' }, h('span', null, 'Could not read the change.'), ' ',
    h('button', { type: 'button', class: 'btn sm', title: st.error, onclick: () => { diffs.set(t.id, { key: '' }); ensureDiff(t, refresh); refresh(); } }, 'Try again'));
  if (!st?.data) return h('div', { class: 'muted dempty' }, 'Reading the branch…');
  const d = st.data;
  if (!d.files.length) return h('div', { class: 'muted dempty' }, d.reason || 'No changes on the branch.');
  return h('div', null,
    h('div', { class: 'meta' }, `${d.files.length} file${d.files.length > 1 ? 's' : ''} against ${d.base} · +${d.additions} −${d.deletions}`, d.truncated ? ' · some patches were cut for size' : ''),
    d.files.map(fileBlock));
}

async function draftPr(t, refresh) {
  prTexts.set(t.id, { busy: true });
  refresh();
  try {
    prTexts.set(t.id, { text: await api(`/api/tasks/${encodeURIComponent(t.id)}/pr-text`, {}) });
  } catch (e) {
    prTexts.set(t.id, { error: String(e?.message || e) });
  }
  refresh();
}

/** Push the branch and open the pull request. Offered only for delivered work still waiting on a branch. */
// Without a draft the pull request gets the task title and no description: the request itself can be private, so it is
// never sent to GitHub unless someone reads the drafted text first.
function openPrBtn(t, title, body, drafted = true) {
  const last = t.attempts.at(-1);
  if (S.hosted || t.merged || t.status !== 'delivered' || !last?.branch || last.prUrl) return null;
  return busyButton(`${t.id}:open-pr`, { class: drafted ? 'btn primary' : 'btn', title: drafted ? 'Push the branch and open a pull request on GitHub with this text (needs gh)' : 'Push the branch and open a pull request on GitHub titled with the task, without a description (needs gh). Draft the text first for one.' }, 'Open pull request', () => act(`/api/tasks/${encodeURIComponent(t.id)}/open-pr`, { title, body }, 'Pull request opened'), renderDrawer);
}

/** The Draft PR text button and, once drafted, the title and description with copy buttons. */
export function prTextBox(t, refresh) {
  const st = prTexts.get(t.id) || {};
  const button = h('button', { class: 'btn', type: 'button', title: 'Write a pull request title and description from the request and the change. Nothing is opened.', disabled: st.busy || null, onclick: () => draftPr(t, refresh) }, st.busy ? 'Drafting…' : 'Draft PR text');
  let result = null;
  if (st.error) result = h('div', { class: 's-blocked sm', style: 'margin-top:8px' }, `Could not draft the text (${st.error}).`);
  else if (st.text && !st.text.title) result = h('div', { class: 'muted sm', style: 'margin-top:8px' }, st.text.reason || 'Nothing to write a pull request for.');
  else if (st.text) {
    const { title, body } = st.text;
    result = h('div', { style: 'margin-top:8px' },
      h('div', { class: 'meta' }, 'Title ', copyBtn(() => title)),
      h('div', { class: 'mono', style: 'font-weight:600;word-break:break-word' }, title),
      h('div', { class: 'meta', style: 'margin-top:8px' }, 'Description ', copyBtn(() => body)),
      h('pre', { class: 'log mono', style: 'max-height:320px;white-space:pre-wrap;margin-top:6px' }, body),
      h('div', { style: 'margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, copyBtn(() => `${title}\n\n${body}`), openPrBtn(t, title, body)));
  }
  return h('div', null, h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, button, st.text?.title ? null : openPrBtn(t, t.title, '', false)), result);
}
