// @ts-check
// The Branches tab: a commit graph of every branch, refreshed while open.
import { api } from '../lib/api.js';
import { h, ico, pressable, sv } from '../lib/dom.js';
import { emptyState } from '../lib/empty.js';
import { skeleton } from '../lib/skeleton.js';
import { ago, when } from '../lib/format.js';
import { openTask, syncUrl } from '../panels/drawer.js';
import { view } from '../shell/nav.js';
import { render } from '../shell/render.js';
import { S, task } from '../state.js';
import { activityList } from './activity.js';

// ───────── branches: a GitKraken-style graph, refreshed every 2 s while open ─────────
// `fresh` asks for a full read (more history) while the graph already on screen stays up until it lands.
const BR = { repo: null, data: null, error: null, timer: null, loading: false, limit: 200, fresh: false };
const BRANCH_STATE = {
  default: ['Default branch', ''],
  merging: ['Merging now', 's-running'],
  open: ['Waiting to merge', 's-active'],
  conflict: ['Conflict', 's-failed'],
  merged: ['Merged', 's-delivered'],
  // git could not compare it with the default branch (a timeout, a missing ref): never shown as merged.
  unknown: ['Could not check', 'muted'],
};
async function loadBranches() {
  if (view.name !== 'branches' || !BR.repo || BR.loading || S?.hosted) return;
  BR.loading = true;
  const fresh = BR.fresh;
  try {
    const q = new URLSearchParams({ repo: BR.repo, limit: String(BR.limit), ...(BR.data?.repo.name === BR.repo && !fresh ? { since: BR.data.sig } : {}) });
    const j = await api(`/api/branches?${q}`);
    const had = BR.error;
    BR.error = null;
    if (fresh) BR.fresh = false;
    if (!j.same || fresh) {
      BR.data = j;
      render(true);
    } else if (had) render(true); // clear the "could not refresh" line
  } catch (e) {
    BR.error = e.message;
    render(true);
  } finally {
    BR.loading = false;
  }
}
export function watchBranches() {
  clearInterval(BR.timer);
  BR.timer = null;
  if (view.name !== 'branches') return;
  BR.timer = setInterval(loadBranches, 2000);
  void loadBranches();
}
const ROW = 28, LANE = 16;
function graphSvg(g, merging) {
  const w = g.lanes * LANE + 12;
  const cx = (lane) => 10 + lane * LANE;
  const cy = (row) => row * ROW + ROW / 2;
  const cls = (lane) => (lane === 0 ? 'c1' : 'c2');
  const paths = g.edges.map((e) => {
    const x1 = cx(e.fromLane), y1 = cy(e.fromRow), x2 = cx(e.toLane), y2 = cy(e.toRow);
    // Straight down in one lane; otherwise bend near the child (a merge's second parent) or near the parent (a branch start).
    const d = x1 === x2 ? `M${x1},${y1}V${y2}`
      : e.second ? `M${x1},${y1}C${x1},${y1 + ROW * 0.8} ${x2},${y1 + ROW * 0.2} ${x2},${y1 + ROW}V${y2}`
      : `M${x1},${y1}V${y2 - ROW}C${x1},${y2 - ROW * 0.2} ${x2},${y2 - ROW * 0.8} ${x2},${y2}`;
    return sv('path', { d, class: `br-edge ${cls(Math.max(e.fromLane, e.toLane))}` });
  });
  const dots = g.nodes.map((n) => sv('circle', { cx: cx(n.lane), cy: cy(n.row), r: n.merge ? 4 : 5, class: `br-dot ${cls(n.lane)}${n.merge ? ' merge' : ''}${merging && n.refs.includes(merging.branch) ? ' live' : ''}` },
    sv('title', null, `${n.short} ${n.subject}\n${n.author} · ${new Date(n.at).toLocaleString()}${n.merge ? '\nMerge commit' : ''}`)));
  return sv('svg', { width: w, height: g.nodes.length * ROW, class: 'br-svg', 'aria-hidden': 'true' }, paths, dots);
}
export function branchesView() {
  if (view.name === 'branches') syncUrl();
  const repos = S.repos || [];
  if (S.hosted) return h('div', { class: 'box empty' }, 'The branch graph reads git on the computer, so it is only on the dashboard there.');
  if (!repos.length) return emptyState({ icon: 'branches', title: 'No projects yet', text: 'The branch graph shows every branch of a project once autobots knows about it.', actions: [{ label: 'Find my projects', href: '#onboarding' }], boxed: true });
  // The project you came from (a project page's Branches link, or the link itself: #branches?repo=web) wins.
  if (view.repo && view.repo !== BR.repo && repos.some((r) => r.name === view.repo)) {
    BR.repo = view.repo;
    BR.data = null;
    setTimeout(loadBranches);
  }
  if (!BR.repo || !repos.some((r) => r.name === BR.repo)) {
    BR.repo = (repos.find((r) => S.tasks.some((t) => t.repo === r.name && t.status === 'running')) || repos[0]).name;
    BR.data = null;
    setTimeout(loadBranches);
  }
  const d = BR.data?.repo.name === BR.repo ? BR.data : null;
  const pick = h('select', { 'aria-label': 'Project', style: 'width:auto;min-width:200px', onchange: (e) => { BR.repo = view.repo = e.target.value; BR.data = null; render(true); void loadBranches(); } }, repos.map((r) => h('option', { value: r.name, selected: r.name === BR.repo }, r.name)));
  const more = d && (d.graph.nodes.length >= BR.limit || BR.fresh) ? h('button', { class: 'btn sm', disabled: BR.fresh, 'aria-busy': BR.fresh ? 'true' : null, onclick: () => { BR.limit = Math.min(1000, BR.limit * 2); BR.fresh = true; render(true); void loadBranches(); } }, BR.fresh ? 'Reading more history…' : 'Show more history') : null;
  const top = h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:16px 0 12px' }, pick,
    // A failed refresh used to leave the old graph looking live; say so and how old the data on screen is.
    d && BR.error ? h('span', { class: 'sm s-failed' }, `Could not refresh: ${BR.error}. Showing data from `, when(d.generatedAt), '.')
      : d ? h('span', { class: 'muted sm' }, `${d.graph.nodes.length === 1 ? '1 newest commit' : `${d.graph.nodes.length} newest commits`} on every branch · updated `, when(d.generatedAt))
      : h('span', { class: 'muted sm' }, BR.error ? '' : 'Reading git…'), h('span', { class: 'grow' }), more);
  if (BR.error && !d) return h('div', null, top, h('div', { class: 'box empty s-failed' }, BR.error));
  if (!d) return h('div', null, top, h('div', { class: 'br-wrap' }, skeleton('list', { label: 'Reading the branches…', count: 8, boxed: true }), skeleton('list', { label: 'Reading the branches…', count: 4, boxed: true })));
  const refChip = (r) => {
    const b = d.branches.find((x) => x.name === r);
    const st = b ? BRANCH_STATE[b.state] : null;
    return h('span', { class: `label br-ref ${st ? st[1] : ''}`, title: st ? st[0] : r }, r);
  };
  const rows = d.graph.nodes.map((n) => h('div', { class: 'br-row', style: `height:${ROW}px` },
    n.refs.map(refChip),
    h('span', { class: 'br-subj', title: n.subject }, n.subject),
    h('span', { class: 'muted sm mono' }, n.short), h('span', { class: 'muted sm br-when' }, ago(n.at))));
  const graph = h('div', { class: 'box br-graph' }, h('div', { class: 'br-scroll' }, graphSvg(d.graph, d.merging), h('div', { class: 'br-rows' }, rows)));
  // Which branches are safe to clean up and which still hold work: a filter by state, kept in the link (?show=).
  const SHOW = { all: () => true, open: (b) => b.state === 'open' || b.state === 'conflict' || b.state === 'merging' || b.state === 'unknown', merged: (b) => b.state === 'merged' };
  const show = SHOW[view.brShow] ? view.brShow : 'all';
  const mine = d.branches.filter((b) => b.state !== 'default');
  const chip = (k, label) => h('button', { type: 'button', class: `btn sm${show === k ? ' primary' : ''}`, 'aria-pressed': String(show === k), onclick: () => { view.brShow = k === 'all' ? '' : k; render(true); } }, label, ' ', h('span', { class: 'cnt' }, mine.filter(SHOW[k]).length));
  const chips = mine.length ? h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px' }, chip('all', 'All'), chip('open', 'Not merged'), chip('merged', 'Merged')) : null;
  const list = d.branches.filter((b) => show === 'all' || (b.state !== 'default' && SHOW[show](b))).map((b) => {
    const [label, cls] = BRANCH_STATE[b.state];
    const open = b.taskId && task(b.taskId) ? () => openTask(b.taskId) : null;
    return h('div', { class: `row${open ? ' click' : ''}`, ...pressable(open) },
      h('div', { class: 'grow' }, h('div', null, h('b', { class: 'mono sm' }, b.name)), h('div', { class: 'meta' }, b.subject, b.detail ? ` · ${b.detail}` : '')),
      h('div', { style: 'text-align:right' }, h('div', { class: `sm ${cls}`, style: 'font-weight:600' }, label), h('div', { class: 'muted sm' }, b.state === 'default' ? '' : b.ahead ? `${b.ahead} commit${b.ahead === 1 ? '' : 's'} ahead · ` : '', ago(b.at))));
  });
  const levelCls = { ok: 's-ok', warn: 's-active', err: 's-failed', info: 'muted' };
  return h('div', null, top,
    d.merging ? h('div', { class: 'box br-live' }, ico('running', 'spin'), h('b', null, d.merging.branch), ' ', h('span', null, d.merging.phase)) : null,
    h('div', { class: 'br-wrap' },
      graph,
      h('div', null,
        h('h2', { style: 'margin-top:0' }, 'Branches', h('span', { class: 'muted sm' }, 'merged counts rebased copies too')),
        chips,
        h('div', { class: 'box' }, list.length ? list : show !== 'all' ? h('div', { class: 'empty' }, 'No branch in this state.') : emptyState({ icon: 'branch', title: 'No branches yet', text: 'Branches that tasks open show up here, with whether they merged.' })),
        h('h2', null, 'Activity'),
        activityList(d.events, levelCls))));
}
