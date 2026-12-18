// @ts-check
// The New task dialog.
import { api } from '../lib/api.js';
import { toast } from '../lib/dialog.js';
import { $, h } from '../lib/dom.js';
import { tr } from '../lib/i18n.js';
import { S } from '../state.js';
import { templates } from '../lib/templates.js';

// ───────── dialog: new task ─────────
// What you typed survives Esc, Cancel and a reload: closing the dialog by accident should not cost a long prompt.
const KEEP = 'ab-newtask-draft';
const kept = () => { try { return localStorage.getItem(KEEP) || ''; } catch { return ''; } };
const keep = (v) => { try { v.trim() ? localStorage.setItem(KEEP, v) : localStorage.removeItem(KEEP); } catch { /* storage full or blocked */ } };
// Module level, not per dialog: Esc closes the dialog while the request is still out, and reopening it with the kept
// draft must not queue the same task a second time.
let inflight = false;
// The server refuses longer descriptions (src/routes/tasks.ts); the textarea stops there instead of failing on submit.
export const MAX_PROMPT = 20000;
// Server refusals by code, in words that say what to do. The server's own text is English and for logs.
const WHY = {
  unknown_repo: 'That project is no longer here. Pick another one.',
  empty_prompt: 'Describe the change first.',
  too_long: 'This description is too long. Shorten it or split it into several tasks.',
};

/**
 * @param {string} [repo] project to preselect
 * @param {{ name: string, feed?: { repos: string[] } }} [computer] queue the task on this linked computer instead of here
 * @param {string} [prompt] start from this text (editing an earlier task) instead of the kept draft
 */
export function newTask(repo, computer, prompt) {
  const d = $('#newtask');
  const names = computer ? computer.feed?.repos ?? [] : S.repos.map((r) => r.name);
  const sel = h('select', { id: 'nt-repo', required: true }, names.map((n) => h('option', { value: n, selected: n === repo }, n)));
  const ta = h('textarea', { id: 'nt-prompt', rows: 5, required: true, maxlength: MAX_PROMPT, placeholder: 'What should change? Be specific: files, behaviour, how to confirm.' });
  const pr = h('select', null, h('option', { value: 2 }, 'Normal'), h('option', { value: 1 }, 'High'), h('option', { value: 3 }, 'Low'));
  const draft = kept();
  ta.value = prompt ?? draft;
  if (prompt) keep(prompt);
  ta.addEventListener('input', () => (ta.setCustomValidity(''), keep(ta.value)));
  const go = async (e) => {
    e.preventDefault();
    const prompt = ta.value.trim();
    if (!prompt) {
      ta.setCustomValidity(tr('Describe the change first.'));
      ta.reportValidity();
      return;
    }
    // Ctrl+Enter skips the disabled button, so check the project here too.
    if (!sel.value) {
      sel.setCustomValidity(tr('Pick a project first.'));
      sel.reportValidity();
      return;
    }
    // A double click or a second Ctrl+Enter while the first request is out would queue the task twice.
    if (inflight) return;
    inflight = true;
    submit.disabled = true;
    ta.readOnly = true;
    try {
      const body = { repo: sel.value, prompt, priority: Number(pr.value) };
      if (computer) await api('/api/peers/act', { name: computer.name, path: '/api/tasks', body });
      else await api('/api/tasks', body);
      keep('');
      d.close();
      toast(computer ? `Task queued on ${computer.name}` : 'Task queued');
    } catch (x) {
      const code = x.report?.status === 413 ? 'too_long' : x.report?.code;
      toast(WHY[code] ?? x.message, true);
      if (code === 'unknown_repo' && !computer) {
        const now = S.repos.map((r) => r.name);
        sel.replaceChildren(...now.map((n) => h('option', { value: n }, n)));
        sel.focus();
      }
    } finally {
      inflight = false;
      ta.readOnly = false;
      submit.disabled = !names.length;
    }
  };
  const submit = h('button', { class: 'btn primary', type: 'submit', title: 'Ctrl+Enter', disabled: !names.length || null }, 'Queue task');
  // Saved prompts from the command box, offered here too. Picking one over typed text can be undone; the Undo sits in
  // the dialog because a toast under a modal dialog cannot be clicked.
  const saved = templates();
  const undo = h('span', { class: 'meta', role: 'status', style: 'margin:0' });
  const set = (v) => { ta.value = v; keep(v); ta.setCustomValidity(''); ta.focus(); };
  // Starting from an earlier task replaced the kept draft: offer it back, like a saved prompt does.
  const lost = prompt && draft.trim() && draft.trim() !== prompt.trim() ? draft : '';
  const tpl = saved.length ? h('select', { 'aria-label': 'Saved prompts', onchange: () => {
    const was = ta.value;
    if (tpl.value) set(saved[Number(tpl.value)]);
    tpl.value = '';
    undo.replaceChildren(...(was.trim() && was.trim() !== ta.value.trim() ? [tr('Replaced what you typed'), ' ', h('button', { type: 'button', class: 'btn sm', onclick: () => (set(was), undo.replaceChildren()) }, 'Undo')] : []));
  } }, h('option', { value: '' }, 'Saved prompts'), saved.map((x, i) => h('option', { value: String(i), 'data-notr': true, title: x }, x.length > 60 ? x.slice(0, 60) + '…' : x))) : null;
  sel.addEventListener('change', () => sel.setCustomValidity(''));
  if (lost) undo.replaceChildren(tr('Replaced your draft'), ' ', h('button', { type: 'button', class: 'btn sm', onclick: () => (set(lost), undo.replaceChildren()) }, 'Undo'));
  d.replaceChildren(h('form', { onsubmit: go }, h('b', { style: 'font-size:var(--fs-lg)' }, computer ? `New task on ${computer.name}` : 'New task'), h('label', null, 'Repository', sel), names.length ? null : h('div', { class: 'meta s-failed', role: 'alert' }, computer ? `${computer.name} has no project to pick from yet.` : 'No project to pick from yet. Add one on the Projects page.'), h('label', null, 'What should be done', ta), tpl || lost ? h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, tpl, undo) : null, h('label', null, 'Priority', pr), h('div', { style: 'display:flex;gap:8px;justify-content:flex-end' }, h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'), submit)));
  ta.addEventListener('keydown', (e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && go(e));
  d.showModal();
  ta.focus();
}
