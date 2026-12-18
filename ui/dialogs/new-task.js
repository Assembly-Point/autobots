// @ts-check
// The New task dialog.
import { api } from '../lib/api.js';
import { toast } from '../lib/dialog.js';
import { $, h } from '../lib/dom.js';
import { S } from '../state.js';

// ───────── dialog: new task ─────────
/**
 * @param {string} [repo] project to preselect
 * @param {{ name: string, feed?: { repos: string[] } }} [computer] queue the task on this linked computer instead of here
 */
export function newTask(repo, computer) {
  const d = $('#newtask');
  const names = computer ? computer.feed?.repos ?? [] : S.repos.map((r) => r.name);
  if (!computer && !names.length) {
    // Without a project there is nothing to queue a task on: say so and point to the way to add one, instead of an empty form.
    d.replaceChildren(h('form', { method: 'dialog', style: 'padding:16px;display:grid;gap:12px' },
      h('b', { style: 'font-size:var(--fs-lg)' }, 'No project yet'),
      h('p', { class: 'muted' }, 'Add a project folder first. autobots only works on git projects it has found.'),
      h('div', { style: 'display:flex;gap:8px;justify-content:flex-end' },
        h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'),
        h('a', { class: 'btn primary', href: '#projects', onclick: () => d.close() }, 'Find my projects'))));
    d.showModal();
    return;
  }
  const sel = h('select', { id: 'nt-repo', required: true }, names.map((n) => h('option', { value: n, selected: n === repo }, n)));
  const ta = h('textarea', { id: 'nt-prompt', rows: 5, required: true, placeholder: 'What should change? Be specific: files, behaviour, how to confirm.' });
  const pr = h('select', null, h('option', { value: 2 }, 'Normal'), h('option', { value: 1 }, 'High'), h('option', { value: 3 }, 'Low'));
  const go = async (e) => {
    e.preventDefault();
    try {
      const body = { repo: sel.value, prompt: ta.value, priority: Number(pr.value) };
      if (computer) await api('/api/peers/act', { name: computer.name, path: '/api/tasks', body });
      else await api('/api/tasks', body);
      d.close();
      toast(computer ? `Task queued on ${computer.name}` : 'Task queued');
    } catch (x) {
      toast(x.message, true);
    }
  };
  d.replaceChildren(h('form', { onsubmit: go }, h('b', { style: 'font-size:var(--fs-lg)' }, computer ? `New task on ${computer.name}` : 'New task'), h('label', null, 'Repository', sel), h('label', null, 'What should be done', ta), h('label', null, 'Priority', pr), h('div', { style: 'display:flex;gap:8px;justify-content:flex-end' }, h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancel'), h('button', { class: 'btn primary', type: 'submit' }, 'Queue task'))));
  ta.addEventListener('keydown', (e) => e.key === 'Enter' && (e.ctrlKey || e.metaKey) && go(e));
  d.showModal();
  ta.focus();
}
