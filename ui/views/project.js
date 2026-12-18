// @ts-check
// One project: what needs you, what is working, what is next and what landed, like a Claude Code session list for one repository.
import { taskRow } from '../components.js';
import { newTask } from '../dialogs/new-task.js';
import { h, ico } from '../lib/dom.js';
import { view } from '../shell/nav.js';
import { SWITCHES, S, byNew, switchOn } from '../state.js';
import { attention, feedSection, statusLine } from './home.js';
import { archivedLabel, isArchived, movedLabel, movedTo } from './projects/table.js';
import { setSwitch } from './projects/switches.js';
import { allAgents, branchChip } from './team.js';

/** What autobots may do on its own here: one toggle each, folded away until you want it. */
function automation(r, open = false) {
  const on = SWITCHES.filter(([k]) => !r.locked?.[k] && switchOn(r, k)).length;
  return h('details', { class: 'auto box', open: open || null },
    h('summary', { class: 'box-h' }, ico('chev', 'chev'), h('b', null, 'Automation'), h('span', { class: 'muted sm' }, `${on} of ${SWITCHES.length} on`)),
    SWITCHES.map(([k, label, tip]) => {
      const lock = r.locked?.[k];
      const isOn = !lock && switchOn(r, k);
      return h('div', { class: 'row auto-row' },
        h('div', { class: 'grow' }, h('b', null, label), h('div', { class: 'meta' }, lock || tip)),
        h('button', { type: 'button', role: 'switch', class: `sw${isOn ? ' on' : ''}${lock ? ' locked' : ''}`, 'aria-checked': String(isOn), 'aria-label': `${label} for ${r.name}`, disabled: S.hosted || !!lock || null, onclick: () => setSwitch(r.name, k, !isOn) }, h('span', { class: 'sw-knob' })));
    }));
}

// ───────── one project ─────────
export function projectView() {
  const name = view.project;
  const r = S.repos?.find((x) => x.name === name);
  const tasks = S.tasks.filter((t) => t.repo === name);
  // The switches that find work on their own: when they are off and nothing is queued, that is the reason.
  const idle = r ? SWITCHES.filter(([k]) => ['ideas', 'files', 'ci'].includes(k) && !r.locked?.[k] && !switchOn(r, k)).map(([, label]) => label) : [];
  const run = tasks.filter((t) => t.status === 'running');
  const blocked = tasks.filter((t) => t.status === 'blocked').sort(byNew);
  const queued = tasks.filter((t) => ['inbox', 'queued'].includes(t.status)).sort(byNew);
  const done = tasks.filter((t) => t.status === 'delivered').sort(byNew);
  const ideas = (S.ideas || []).filter((i) => i.repo === name && !i.vetoed);
  const go = (hash, filter) => () => { view.repo = name; view.filter = filter || view.filter; view.q = ''; location.hash = hash; };
  const how = r && (!r.hasOrigin ? 'keeps a local branch (no remote)' : { merge: 'merges when checks pass', pr: 'opens pull requests', branch: 'keeps a branch' }[r.deliver] || r.deliver);
  const paused = r && !switchOn(r, 'run');
  return h('div', { class: 'proj-page feed' },
    h('div', { class: 'pp-h' },
      h('span', { class: 'av pc', 'aria-hidden': 'true' }, ico('repo', '', 20)),
      h('div', { class: 'grow' }, h('h1', null, name), h('div', { class: 'meta' }, r ? (r.remote || (r.hasOrigin ? 'origin' : 'local only')) : 'not found on disk')),
      S.hosted || !r ? null : h('button', { class: 'btn', type: 'button', onclick: () => newTask(name) }, ico('plus', '', 14), 'New task')),
    r ? null : h('div', { class: 'box' }, h('div', { class: 'empty' }, 'This project is not on this computer any more, so nothing new can start here. Its past tasks stay listed below.')),
    r ? h('div', { class: 'pp-tags' },
      branchChip(r.defaultBranch || 'main', 'Default branch'),
      h('span', { class: 'label' }, how),
      paused ? h('span', { class: 'label paused' }, 'Paused') : null,
      r.deploy ? h('span', { class: 'label' }, 'deploys after each merge') : null,
      isArchived(name) ? archivedLabel() : null,
      movedTo(name) ? movedLabel(name) : null) : null,
    statusLine(run, queued, { project: name, paused: !!paused }),
    blocked.length ? attention(blocked) : null,
    feedSection('Working now', 'running', 's-running', run, { repo: name }),
    feedSection('Up next', 'queued', '', queued, { max: 6, repo: name }),
    done.length ? [h('h2', { class: 's-delivered' }, ico('delivered', 's-delivered'), 'Delivered', h('span', { class: 'cnt' }, done.length), done.length > 6 ? h('a', { class: 'sm feed-all', href: '#tasks', onclick: go('#tasks', 'done') }, 'See all') : null), h('div', { class: 'box' }, done.slice(0, 6).map((t) => taskRow(t)))] : null,
    // With no tasks, say which switch explains it: ideas off means the scouts propose nothing here.
    !tasks.length && r ? h('div', { class: 'box' }, h('div', { class: 'empty' }, idle.length ? [h('span', null, 'No tasks for this project yet. Off under Automation below:'), ' ', idle.flatMap((l, i) => [i ? ', ' : '', h('span', null, l)])] : 'No tasks for this project yet. Describe a change above.')) : null,
    ideas.length ? h('div', { class: 'feed-links' }, h('a', { href: '#ideas', onclick: go('#ideas') }, ideas.length === 1 ? '1 idea from the scouts' : `${ideas.length} ideas from the scouts`), h('a', { href: '#branches', onclick: go('#branches') }, 'Branches')) : h('div', { class: 'feed-links' }, h('a', { href: '#branches', onclick: go('#branches') }, 'Branches')),
    r && !S.hosted ? automation(r, !tasks.length && idle.length > 0) : null);
}

/** Compact list of projects for phones, like a repository list: tap one to open its page. */
export function projectCards() {
  const ag = allAgents();
  return h('div', { class: 'box lis proj-cards' }, (S.repos || []).map((r) => {
    const n = ag.filter((a) => a.repo === r.name).length;
    const b = S.tasks.filter((t) => t.repo === r.name && t.status === 'blocked').length;
    return h('a', { class: `li${isArchived(r.name) ? ' archived' : ''}`, href: `#project/${encodeURIComponent(r.name)}` },
      h('span', { class: 'li-i' }, ico('repo', '', 16)),
      h('span', { class: 'grow' }, h('b', null, r.name), isArchived(r.name) ? [' ', archivedLabel()] : null, movedTo(r.name) ? [' ', movedLabel(r.name)] : null, h('div', { class: 'meta' }, r.remote || (r.hasOrigin ? 'origin' : 'local only'))),
      // Phones have no hover, so the counts carry their words.
      n ? h('span', { class: 'st s-running' }, ico('running', 'spin', 12), `${n} working`) : null,
      b ? h('span', { class: 'cnt attn' }, `${b} need you`) : r.open ? h('span', { class: 'cnt' }, `${r.open} open`) : null,
      ico('chev', 'muted'));
  }));
}
