// @ts-check
// The sidebar: New task, Home, your projects (most recently active first) and Settings, like the session list in Claude Code.
import { newTask } from '../dialogs/new-task.js';
import { $, h, ico } from '../lib/dom.js';
import { S } from '../state.js';
import { inSettings, view } from './nav.js';
import { openPalette } from './palette.js';
import { isArchived } from '../views/projects/table.js';

const FIRST = 12;
let showAll = false;

/** Projects with the work they have right now, busiest and most recent first. */
function projectRows() {
  const by = new Map();
  for (const t of S.tasks) {
    const x = by.get(t.repo) || { running: 0, blocked: 0, last: 0 };
    if (t.status === 'running') x.running++;
    if (t.status === 'blocked') x.blocked++;
    if (t.updated > x.last) x.last = t.updated;
    by.set(t.repo, x);
  }
  return (S.repos || [])
    .filter((r) => !isArchived(r.name))
    .map((r) => ({ name: r.name, ...(by.get(r.name) || { running: 0, blocked: 0, last: 0 }) }))
    .sort((a, b) => b.running - a.running || b.last - a.last || a.name.localeCompare(b.name));
}

export function paintSidebar() {
  const nav = $('#nav');
  if (!nav || !S) return;
  const blocked = S.tasks.filter((t) => t.status === 'blocked').length;
  const running = S.tasks.filter((t) => t.status === 'running').length;
  const rows = projectRows();
  // The project you are in stays in the list even when it is not among the busiest.
  const keep = view.name === 'project' ? rows.findIndex((r) => r.name === view.project) : -1;
  const shown = showAll ? rows : rows.filter((r, i) => i < FIRST || i === keep);
  const link = (href, current, ...kids) => h('a', { href, 'aria-current': current ? 'page' : null }, ...kids);
  // replaceChildren turns a null into the text "null", so the optional parts are filtered out first.
  nav.replaceChildren(...[
    S.hosted ? null : h('button', { type: 'button', class: 'btn sb-new', onclick: () => newTask(view.name === 'project' ? view.project : undefined) }, ico('plus', '', 16), 'New task', h('kbd', null, 'C')),
    link('#home', view.name === 'home', h('span', { class: 'ico' }, ico('home', '', 16)), 'Home',
      blocked ? h('span', { class: 'cnt attn', title: `${blocked} need you` }, blocked) : running ? h('span', { class: 'cnt', title: `${running} running` }, running) : null),
    // The palette reaches every page that is not in the sidebar; without a visible way in, only Ctrl+K users find them.
    h('a', { href: '#', role: 'button', class: 'sb-go', onclick: (e) => { e.preventDefault(); openPalette(); } }, h('span', { class: 'ico' }, ico('search', '', 16)), 'Go to…', h('kbd', null, /Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K')),
    h('div', { class: 'sb-h' }, h('span', null, 'Projects'), h('a', { href: '#projects', title: 'All projects, with their settings', 'aria-current': view.name === 'projects' ? 'page' : null }, 'Manage')),
    rows.length
      ? h('div', { class: 'sb-list' }, shown.map((r) => link(`#project/${encodeURIComponent(r.name)}`, view.name === 'project' && view.project === r.name,
        h('span', { class: `sb-dot${r.running ? ' run' : r.blocked ? ' bad' : ''}`, 'aria-hidden': 'true' }),
        h('span', { class: 'sb-name', title: r.name }, r.name),
        r.blocked ? h('span', { class: 'cnt attn', title: `${r.blocked} need you` }, r.blocked) : r.running ? h('span', { class: 'cnt', title: `${r.running} running` }, r.running) : null)))
      : h('div', { class: 'sb-empty' }, 'No projects found yet.'),
    rows.length > FIRST ? h('button', { type: 'button', class: 'sb-more', onclick: () => { showAll = !showAll; paintSidebar(); } }, showAll ? 'Show fewer' : `Show all ${rows.length}`) : null,
    h('div', { class: 'sb-foot' }, link('#settings', inSettings(view.name), h('span', { class: 'ico' }, ico('settings', '', 16)), 'Settings')),
  ].filter(Boolean));
}
