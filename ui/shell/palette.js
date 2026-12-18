// @ts-check
// Ctrl+K (Cmd+K): type to jump to a view, a project, a task or an Ask AI chat. Enter opens the highlighted one, arrows move.
import { api } from '../lib/api.js';
import { h } from '../lib/dom.js';
import { openTask } from '../panels/drawer.js';
import { S } from '../state.js';
import { TABS } from './nav.js';

/** @type {HTMLDialogElement | null} */
let dlg = null;

function entries() {
  const go = (hash) => () => (location.hash = hash);
  return [
    ...TABS.map(([id, label]) => ({ kind: 'View', label, text: label, run: go(`#${id}`) })),
    ...(S?.repos || []).map((r) => ({ kind: 'Project', label: r.name, text: r.name, run: go(`#project/${encodeURIComponent(r.name)}`) })),
    ...[...(S?.tasks || [])].sort((a, b) => b.updated - a.updated).map((t) => ({ kind: 'Task', label: t.title || t.id, text: `${t.title} ${t.repo} ${t.id}`, run: () => openTask(t.id) })),
  ];
}

/** Every typed word must appear somewhere in the entry. */
export const matches = (text, query) => query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text.toLowerCase().includes(w));

export function openPalette() {
  if (dlg?.open) return dlg.close();
  dlg?.remove();
  let all = entries();
  // Ask AI chats are not in the state: fetch them, and show them once they arrive (the list is usable at once).
  api('/api/chat/sessions?limit=200').then(({ sessions }) => {
    if (!dlg?.open) return;
    all = [...all, ...sessions.map((c) => ({ kind: 'Chat', label: c.title || 'New chat', text: `${c.title} ${c.repo} ${c.preview}`, run: () => (location.hash = `#ide?chat=${encodeURIComponent(c.id)}`) }))];
    paint();
  }, () => { /* offline: views, projects and tasks still work */ });
  let shown = all;
  let at = 0;
  const input = h('input', { type: 'text', placeholder: 'Go to a view, project, task or chat…', 'aria-label': 'Go to', autocomplete: 'off' });
  const list = h('div', { class: 'pal-list', role: 'listbox' });
  const pick = (e) => { if (!e) return; dlg?.close(); e.run(); };
  const paint = () => {
    const hits = all.filter((e) => matches(e.text, input.value));
    shown = hits.slice(0, 12);
    at = Math.min(at, Math.max(0, shown.length - 1));
    list.replaceChildren(...(shown.length
      ? shown.map((e, i) => h('button', { type: 'button', class: 'pal-item', role: 'option', 'aria-selected': i === at ? 'true' : 'false', onclick: () => pick(e) },
        h('span', { class: 'pal-label', 'data-notr': e.kind !== 'View' || null }, e.label), h('span', { class: 'muted sm' }, e.kind)))
      : [h('div', { class: 'muted pal-none' }, 'Nothing matches.')]),
      // Twelve rows and no word about the rest read as "that is all there is".
      hits.length > shown.length ? h('div', { class: 'muted sm pal-none' }, h('span', null, `${shown.length} of ${hits.length}`), ' · ', h('span', null, 'Keep typing to narrow it.')) : null);
  };
  input.addEventListener('input', () => ((at = 0), paint()));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') (e.preventDefault(), (at = (at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length)), paint());
    else if (e.key === 'Enter' && !e.isComposing) (e.preventDefault(), pick(shown[at]));
  });
  dlg = h('dialog', { class: 'pal', 'aria-label': 'Go to', onclick: (e) => e.target === dlg && dlg?.close() }, input, list);
  document.body.append(dlg);
  dlg.showModal();
  paint();
  input.focus();
}
