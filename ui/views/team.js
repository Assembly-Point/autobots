// @ts-check
// The Agents tab: you, one orchestrator per computer, and its agents.
import { repoTag, showTasks } from '../components.js';
import { h, ico, pressable } from '../lib/dom.js';
import { emptyState } from '../lib/empty.js';
import { plural, when } from '../lib/format.js';
import { openTask, syncUrl } from '../panels/drawer.js';
import { view } from '../shell/nav.js';
import { render } from '../shell/render.js';
import { S, STATUS, askLine, askWhy, engineInfo, openKeys, task } from '../state.js';

// ───────── your team: you → one orchestrator per computer → its agents ─────────
// Each computer's runner is an orchestrator. Its agents are the engines working on tasks (each in its own worktree
// and branch) and, while a pass runs, the scouts. Every computer reports them in its summary, so this view shows
// the whole team, also on the hosted copy, where only the computer that publishes is connected.

const DAY_MS = 86_400_000;
/** Every agent at work, on every computer: { kind: 'task' | 'scout', computer, ... }. */
export function allAgents() {
  const out = [];
  for (const c of S.computers || []) {
    if (!c.online || !c.data) continue;
    for (const a of c.data.running || []) out.push({ kind: 'task', computer: c, ...a });
    const sc = c.data.scouts;
    if (sc) for (const x of sc.agents || []) if (x.state === 'working') out.push({ kind: 'scout', computer: c, repo: sc.repo, stage: sc.stage, ...x, id: `${c.name}:${x.name}` });
  }
  return out;
}
// The hosted copy merges every publishing computer's tasks, so any agent there can open its task.
const localTask = (a) => (a.computer?.self || S.hosted) && a.kind === 'task' ? task(a.id) : null;
export const branchChip = (name, title) => h('span', { class: 'brch', title: title || name }, ico('branch', '', 12), h('span', null, name));

export function agentRow(a, { showComputer = false, showRepo = true } = {}) {
  const open = localTask(a);
  if (a.kind === 'scout') {
    return h('div', { class: 'agent' },
      h('span', { class: 'av scout', 'aria-hidden': 'true' }, ico('scout', '', 16)),
      h('div', { class: 'grow' },
        h('div', { class: 'agent-h' }, h('b', null, a.name), h('span', { class: 'label' }, 'scout'), a.provider ? h('span', { class: 'muted sm' }, a.provider) : null),
        h('div', { class: 'agent-t' }, showRepo ? [repoTag(a.repo), ' '] : null, a.doing),
        h('div', { class: 'meta agent-m' }, showComputer ? h('span', null, ico('computer', '', 12), ' ', a.computer.name) : null, h('span', null, when(a.since, 'elapsed')))));
  }
  const info = engineInfo(a.engine);
  const pct = a.steps ? Math.round(((a.done || 0) / a.steps) * 100) : null;
  return h('div', { class: `agent${open ? ' click' : ''}`, role: open ? 'button' : null, tabindex: open ? '0' : null, title: open ? 'Open this task' : null, onclick: open ? () => openTask(a.id) : null, onkeydown: open ? (e) => { if (e.key === 'Enter') openTask(a.id); } : null },
    h('span', { class: 'av', 'aria-hidden': 'true' }, h('i', null, ico(info.icon, '', 16)), h('span', { class: 'ring' })),
    h('div', { class: 'grow' },
      h('div', { class: 'agent-h' }, h('b', null, info.name), showRepo ? repoTag(a.repo) : null, a.attempt > 1 ? h('span', { class: 'label', title: 'Attempt number' }, `try ${a.attempt}`) : null),
      h('div', { class: 'agent-t' }, a.title),
      h('div', { class: 'meta agent-m' },
        a.branch ? branchChip(a.branch, `Works on ${a.branch}${a.base ? `, lands on ${a.base}` : ''}`) : null,
        a.base ? h('span', { class: 'muted' }, '→ ', a.base) : null,
        showComputer ? h('span', { class: 'on-pc' }, ico('computer', '', 12), ' ', a.computer.name) : null),
      h('div', { class: 'meta agent-m' }, h('span', { class: 's-running' }, a.step || a.phase || 'Working'), a.steps ? h('span', null, `${a.done || 0}/${a.steps}`) : null, a.startedAt ? h('span', null, when(a.startedAt, 'elapsed')) : null),
      pct != null ? h('div', { class: 'bar thin' }, h('i', { style: `width:${Math.max(4, pct)}%` })) : null));
}

const REPORT = { delivered: ['delivered', 's-delivered'], merged: ['merged', 's-done'], cancelled: ['cancelled', 'muted'], blocked: ['blocked', 's-blocked'] };
function reportRow(x, c) {
  const local = c?.self || S.hosted ? task(x.id) : null;
  const [icon, cls] = REPORT[x.status] || ['queued', 'muted'];
  const how = x.status === 'merged' ? 'Merged' : x.how === 'pr' ? 'PR opened' : x.how === 'branch' ? 'Left on a branch' : x.status === 'blocked' ? askLine(x) : STATUS[x.status] || x.status;
  return h('div', { class: `report${local ? ' click' : ''}`, ...pressable(local ? () => openTask(x.id) : null) },
    h('span', { class: cls }, ico(icon, '', 14)),
    h('div', { class: 'grow' },
      h('div', { class: 'title sm' }, repoTag(x.repo), ' ', h('span', { 'data-notr': '' }, x.title)),
      h('div', { class: 'meta' }, h('span', { class: cls }, how), ' · ', when(x.at), x.branch && x.status !== 'merged' ? [' · ', branchChip(x.branch)] : null, x.prUrl ? [' · ', h('a', { href: x.prUrl, target: '_blank', rel: 'noreferrer', onclick: (e) => e.stopPropagation() }, 'pull request')] : null),
      x.status === 'blocked' && askWhy(x) ? h('div', { class: 'meta row-note' }, askWhy(x)) : null));
}

/** One line an orchestrator would say to you about its computer. */
function orchSentence(c) {
  const d = c.data;
  // The raw network error ("connect ETIMEDOUT 192.168…") stays in the hover text; the sentence says what it means.
  if (!c.online || !d) return [h('span', { title: c.error || null }, c.error ? 'Not reachable' : 'Offline'), c.seenAt ? [' · last seen ', when(c.seenAt)] : null];
  if (d.paused) return [h('span', { class: 's-attn' }, 'Paused'), ` · ${d.queued} queued`];
  const n = (d.running || []).length + (d.scouts?.agents?.filter((x) => x.state === 'working').length || 0);
  const parts = [n ? h('span', { class: 's-running' }, plural(n, 'agent') + ' working') : 'Idle'];
  if (d.blocked) parts.push(h('b', { class: 's-blocked' }, `${d.blocked} need${d.blocked === 1 ? 's' : ''} you`));
  if (d.queued) parts.push(`${d.queued} queued`);
  parts.push(`${d.delivered24h} delivered in 24h`);
  return parts.flatMap((p, i) => (i ? [' · ', p] : [p]));
}

export function orchestratorCard(c, { compact = false } = {}) {
  const d = c.data;
  const ag = allAgents().filter((a) => a.computer === c);
  const state = !c.online ? 'off' : d?.paused ? 'paused' : ag.length ? 'busy' : 'idle';
  const head = h('div', { class: 'orch-h' },
    h('span', { class: `av pc ${state}`, 'aria-hidden': 'true' }, ico('computer', '', 18)),
    h('div', { class: 'grow' },
      h('div', { class: 'orch-n' }, h('b', null, c.name), c.self ? h('span', { class: 'label' }, S.hosted ? 'publishing' : 'this computer') : null),
      h('div', { class: 'meta' }, 'Orchestrator · ', c.online && d ? ['up ', when(d.startedAt, 'elapsed'), ' · checked in ', when(c.seenAt || d.tickAt)] : c.seenAt ? ['last seen ', when(c.seenAt)] : 'never seen')),
    h('span', { class: `dot ${c.online ? (d?.paused ? 'unchecked' : 'ok') : 'error'}`, title: state }));
  const say = h('div', { class: 'orch-say' }, orchSentence(c));
  if (compact) return h('a', { class: 'orch compact', href: '#team' }, head, say);
  const body = [head, say];
  if (ag.length) body.push(h('div', { class: 'tree-l' }, ag.map((a) => agentRow(a))));
  else if (c.online && d) body.push(h('div', { class: 'meta orch-empty' }, d.paused ? 'All work on this computer is paused.' : d.waiting || (c.self && S.computer?.waiting) ? 'Waiting for an engine before the next task.' : d.queued ? 'Starting the next task…' : 'No agent is working right now.'));
  const needs = d?.needsYou || [];
  const reps = d?.reports || [];
  if (needs.length || reps.length) {
    const k = `rep:${c.name}`;
    const det = h('details', { class: 'reports', 'data-k': k, open: openKeys.has(k) || (!openKeys.has('~' + k) && needs.length > 0) },
      h('summary', null, ico('chev', 'chev', 12), 'Reports', h('span', { class: 'cnt' }, needs.length + reps.length), needs.length ? h('span', { class: 'cnt attn' }, `${Math.max(needs.length, d.blocked || 0)} need you`) : null),
      needs.map((x) => reportRow(x, c)),
      // The server sends the newest 5: say how many more wait, so this count agrees with the one at the top.
      (d.blocked || 0) > needs.length ? h('div', { class: 'meta rep-more' }, c.self ? h('a', { href: '#tasks?f=blocked' }, `${d.blocked - needs.length} more need you`) : `${d.blocked - needs.length} more need you`) : null,
      reps.map((x) => reportRow(x, c)));
    det.addEventListener('toggle', () => (det.open ? (openKeys.add(k), openKeys.delete('~' + k)) : (openKeys.delete(k), openKeys.add('~' + k))));
    body.push(det);
  }
  return h('section', { class: 'orch' }, body);
}

/** You, at the top of the tree: everything your orchestrators report, in one card. */
function youCard() {
  const comps = S.computers || [];
  const online = comps.filter((c) => c.online);
  const ag = allAgents();
  const need = online.reduce((n, c) => n + (c.data?.blocked || 0), 0);
  const done = online.reduce((n, c) => n + (c.data?.delivered24h || 0), 0);
  const projects = new Set(ag.map((a) => a.repo));
  const queued = online.reduce((n, c) => n + (c.data?.queued || 0), 0);
  const paused = online.some((c) => c.data?.paused);
  return h('div', { class: 'you' },
    h('span', { class: 'av you-av', 'aria-hidden': 'true' }, ico('you', '', 18)),
    h('div', { class: 'grow' },
      // "All quiet in 0 projects" next to "3 need you" read as a contradiction: name the projects only when agents work in them.
      // "All quiet" next to a paused computer with work queued answered "is anything stuck?" with no.
      h('div', { class: 'you-t' }, ag.length ? `${plural(ag.length, 'agent')} working` : paused && queued ? `Paused, ${queued.toLocaleString()} queued` : queued ? `${queued.toLocaleString()} waiting to start` : need ? 'No agent working' : 'All quiet', ' ',
        h('span', { class: 'muted' }, `${ag.length ? `in ${projects.size.toLocaleString()} project${projects.size === 1 ? '' : 's'} ` : ''}on ${online.length}/${comps.length.toLocaleString()} computer${comps.length === 1 ? "" : "s"}`)),
      h('div', { class: 'you-k' },
        h('button', { type: 'button', class: `kchip${need ? ' attn' : ''}`, onclick: () => showTasks('blocked') }, h('b', null, need), ' need you'),
        // What runs next is the queue, in the order the runner takes it.
        queued ? h('button', { type: 'button', class: 'kchip', onclick: () => showTasks('queued') }, h('b', null, queued), ' queued') : null,
        h('button', { type: 'button', class: 'kchip', onclick: () => showTasks('done', '', Date.now() - 864e5) }, h('b', null, done), ' delivered in 24h'))));
}

// A link's ?by= wins; otherwise the last choice on this browser.
const teamBy = () => { if (view.teamBy === 'project' || view.teamBy === 'computer') return view.teamBy; try { return localStorage.getItem('teamBy') || 'computer'; } catch { return 'computer'; } };
export function teamView() {
  const by = teamBy();
  view.teamBy = by;
  if (view.name === 'team') syncUrl();
  const seg = (k, label) => h('button', { type: 'button', class: `seg-b${by === k ? ' on' : ''}`, 'aria-pressed': String(by === k), onclick: () => { view.teamBy = k; try { localStorage.setItem('teamBy', k); } catch {} render(true); } }, label);
  const top = [youCard(), h('div', { class: 'seg', role: 'group', 'aria-label': 'Group agents by' }, seg('computer', 'By computer'), seg('project', 'By project'))];
  if (by === 'project') {
    const ag = allAgents();
    const names = [...new Set([...(S.repos || []).map((r) => r.name), ...ag.map((a) => a.repo)])].filter((n) => ag.some((a) => a.repo === n));
    return h('div', { class: 'team' }, top,
      names.length ? names.map((n) => h('section', { class: 'orch' },
        h('a', { class: 'orch-h', href: `#project/${encodeURIComponent(n)}` }, h('span', { class: 'av pc', 'aria-hidden': 'true' }, ico('repo', '', 18)), h('div', { class: 'grow' }, h('b', null, n), h('div', { class: 'meta' }, S.repos?.find((r) => r.name === n)?.remote || '')), h('span', { class: 'cnt' }, ag.filter((a) => a.repo === n).length), ico('chev', 'muted')),
        h('div', { class: 'tree-l' }, ag.filter((a) => a.repo === n).map((a) => agentRow(a, { showComputer: true, showRepo: false })))))
        : emptyState({ icon: 'team', title: 'No agent is working right now', text: 'Agents show up here, by project, while they work on a task.', actions: [{ label: 'See the queue', href: '#tasks' }], boxed: true }));
  }
  const comps = [...(S.computers || [])].sort((a, b) => Number(b.online) - Number(a.online));
  return h('div', { class: 'team' }, top, comps.map((c) => orchestratorCard(c)),
    h('p', { class: 'muted sm', style: 'text-align:center' }, h('a', { href: '#computers' }, 'Add a computer')));
}
