// @ts-check
// render() and route(): draw the header, banners and the current view from S.
import { showTasks, sigOf } from '../components.js';
import { launchInfo, showConnHelp } from '../dialogs/connection.js';
import { lostHidden, setLostHidden, syncLost } from '../dialogs/lost.js';
import { announce } from '../lib/announce.js';
import { $, h, relabel } from '../lib/dom.js';
import { draftKey, restoreDrafts } from '../lib/drafts.js';
import { loadView, saveView } from '../lib/prefs.js';
import { when } from '../lib/format.js';
import { closeDrawer, drawerId, openTask, paintCrumbs, parseUrl, renderDrawer, setUrl } from '../panels/drawer.js';
import { applyPageQuery } from '../lib/listurl.js';
import { CMD } from './command.js';
import { TABS, inSettings, view } from './nav.js';
import { paintSidebar } from './sidebar.js';
import { paintTabbar } from './tabbar.js';
import { settingsFrame } from '../views/settings-frame.js';
import { HOSTED_STALE_MS, S, isOpen, lastOkAt, live, lostAt, mergeFailed, pageStart, task } from '../state.js';
import { activityView, busyOps } from '../views/activity.js';
import { branchesView, watchBranches } from '../views/branches.js';
import { computersView } from '../views/computers.js';
import { homeView } from '../views/home.js';
import { ideasView } from '../views/ideas.js';
import { ideView } from '../views/ide.js';
import { projectView } from '../views/project.js';
import { dragging, refocus } from '../views/projects/order.js';
import { projectsView } from '../views/projects/table.js';
import { providersView } from '../views/providers.js';
import { requestsView } from '../views/requests.js';
import { carteView } from '../views/carte.js';
import { notFoundView } from '../views/notfound.js';
import { settingsView } from '../views/settings.js';
import { setupView } from '../views/setup.js';
import { tasksView } from '../views/tasks.js';
import { usageView } from '../views/usage.js';
import { allAgents, teamView } from '../views/team.js';
/** Names a text-like input (search, filter, number) so the same box can be found after a rebuild. */
const fieldName = (el) => el.id || el.name || el.getAttribute('aria-label') || el.placeholder || el.className;
function fieldKey(el) {
  if (el?.tagName !== 'INPUT' || !['text', 'search', 'number', 'url', 'email'].includes(el.type)) return null;
  const name = fieldName(el);
  if (!name) return null;
  const same = [...(el.closest('#view')?.querySelectorAll('input') || [])].filter((x) => fieldName(x) === name);
  return `${name}|${same.indexOf(el)}`;
}

export const VIEWS = { home: homeView, team: teamView, project: projectView, tasks: tasksView, projects: projectsView, ide: ideView, branches: branchesView, ideas: ideasView, providers: providersView, usage: usageView, requests: requestsView, carte: carteView, computers: computersView, activity: activityView, onboarding: setupView, settings: settingsView, notfound: notFoundView };
let lastSig = '';

// The sidebar sticks just under the header, so tell the CSS how tall the header is right now.
export function sizeHeader() {
  const hh = $('.hdr')?.offsetHeight;
  if (hh) document.documentElement.style.setProperty('--hdr-h', `${hh}px`);
}
addEventListener('resize', sizeHeader);
// Remember how far down each page you were, so going back to it (or reloading) lands in the same place.
let scrollTimer = 0;
addEventListener('scroll', () => { clearTimeout(scrollTimer); scrollTimer = setTimeout(() => saveView(view, location.hash, scrollY), 250); }, { passive: true });

// Show or hide the sidebar (desktop); the choice is remembered on this device.
export function initSidebar() {
  const btn = $('#sidebtn');
  // Menu lines while the sidebar is hidden; a "collapse" icon (panel with a left arrow) while it is open.
  const icon = (off) => { const p = btn.querySelector('svg'); if (p) p.innerHTML = off ? '<path d="M2 4h12M2 8h12M2 12h12"/>' : '<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M6 2.5v11M11 6 9 8l2 2"/>'; btn.title = off ? 'Show the sidebar' : 'Collapse the sidebar'; };
  const set = (off) => {
    document.body.classList.toggle('side-off', off);
    btn.setAttribute('aria-expanded', String(!off));
    icon(off);
    try { localStorage.setItem('ab-side-off', off ? '1' : '0'); } catch { /* ignore */ }
  };
  let off = false;
  try { off = localStorage.getItem('ab-side-off') === '1'; } catch { /* ignore */ }
  document.body.classList.toggle('side-off', off);
  btn.setAttribute('aria-expanded', String(!off));
  icon(off);
  btn.onclick = () => set(!document.body.classList.contains('side-off'));
}

/** The last state announced for the header pill, so each change is said once. */
let pillMood = '';
/** A time of day, with the weekday when it is not within the next day (a weekly cap). */
const clockAt = (t) => new Date(t).toLocaleString([], t - Date.now() > 20 * 3600_000 ? { weekday: 'short', hour: '2-digit', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit' });

export function render(force) {
  if (!S) return;
  launchInfo(); // remember where autobots runs from, for the connection help
  // The IDE tab keeps its own chat state, so runner updates must not rebuild it.
  const sig = view.name === 'ide' ? 'ide' : sigOf(S, view.name + (view.filter || '') + (view.q || '') + '|' + (view.repo || '') + '|' + (view.name === 'project' ? view.project : ''), view.name);
  const changed = force || sig !== lastSig;
  lastSig = sig;
  $('#cmd').hidden = (view.name !== 'home' && view.name !== 'project') || !!S.hosted; // the hosted copy cannot plan goals
  $('#app').classList.toggle('wide', view.name === 'projects'); // the Projects table needs the room
  $('#app').classList.toggle('narrow', view.name === 'home' || view.name === 'project'); // a feed reads best in one column
  CMD.paint?.();
  restoreDrafts($('#cmd')); // the command box keeps its text across a reload
  // header
  const open = S.tasks.filter(isOpen).length;
  const blocked = S.tasks.filter((t) => t.status === 'blocked').length;
  const needYou = blocked + S.tasks.filter(mergeFailed).length; // what Home lists as needing you
  paintTabbar({ home: needYou || '', tasks: blocked || open });
  paintSidebar();
  paintCrumbs();
  sizeHeader();
  const pause = $('#pause');
  relabel(pause, S.computer.paused ? 'Resume' : 'Pause');
  pause.className = `btn sm${S.computer.paused ? ' primary' : ''}`;
  // Pause stops new work only: say so, so nobody pauses to stop spending and leaves tasks running.
  pause.title = S.computer.paused ? 'Let tasks start again' : 'Stop starting new tasks. Running ones finish unless you cancel them.';
  const stalled = S.hosted ? Date.now() - (S.pushedAt ?? 0) > HOSTED_STALE_MS : Date.now() - S.computer.tickAt > 30000 && S.computer.tickAt > 0;
  pause.style.display = S.hosted ? 'none' : ''; // the hosted copy cannot pause the runner
  $('#askbtn').hidden = !!S.hosted; // Ask AI runs on your computer, not on the hosted copy
  const pill = $('#live');
  // Queued work held because every engine is out (a usage cap overnight, a sign-in): "Idle" would read as nothing to do.
  const waiting = live && !stalled && !S.hosted && !S.computer.paused && !S.computer.running.length && S.computer.waiting?.kind === 'engines' ? S.computer.waiting : null;
  pill.className = `pill ${!live ? 'bad' : stalled || waiting ? 'warn' : 'ok'}${live && !stalled && S.computer.paused && !S.hosted ? ' is-paused' : ''}`;
  pill.textContent = !live ? 'Reconnecting…' : S.hosted ? (stalled ? 'Copy is out of date' : 'Read-only copy') : stalled ? 'Runner stalled' : S.computer.paused ? (S.computer.running.length ? `Paused · ${S.computer.running.length} still running` : 'Paused') : S.computer.running.length ? `${S.computer.running.length} running` : waiting ? 'Waiting' : 'Idle';
  const running = live && !stalled && S.computer.running.length > 0;
  // The pill changes colour and words as the connection and the runner change; say it once per kind of change.
  const mood = !live ? 'Lost connection to autobots. Retrying.' : stalled ? (S.hosted ? 'The read-only copy is out of date.' : 'The runner seems stuck.') : S.computer.paused ? 'Work is paused.' : running ? 'Tasks are running.' : waiting ? 'Tasks are waiting for an engine.' : 'Autobots is idle.';
  // Nothing is said until the page has been live once: the first state is where things stand, not a change.
  if (live || pillMood) {
    if (pillMood && mood !== pillMood) announce(mood);
    pillMood = mood;
  }
  pill.onclick = !live ? showConnHelp : running ? () => showTasks('running') : waiting ? () => (location.hash = '#providers') : () => (location.hash = '#activity');
  // A block body: an arrow that returns false for Tab cancels it, and keyboard users were stuck on this pill.
  pill.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pill.onclick(); } };
  pill.setAttribute('role', 'button');
  pill.tabIndex = 0;
  pill.title = !live ? 'Connection lost: click for causes and how to fix' : running ? 'Show the running tasks' : waiting ? [waiting.text, waiting.until ? `Back at ${clockAt(waiting.until)}.` : '', 'Click to open Providers.'].filter(Boolean).join('\n') : S.computer.paused && live ? 'Work is paused. Press Resume in the header to continue.' : 'Show recent activity';
  const b = [];
  syncLost(); // while disconnected this is the full-screen notice; the thin banner is only for the other states
  if (!live) {
    if (lostHidden === (lostAt ?? pageStart)) b.push(h('div', { class: 'bn' }, lastOkAt ? 'Lost connection to the runner ' : 'Cannot reach the runner ', when(lostAt ?? pageStart), '. Retrying automatically… ', h('button', { class: 'btn sm', type: 'button', onclick: () => { setLostHidden(null); syncLost(); } }, 'Show full screen notice')));
  }
  else if (S.hosted) b.push(h('div', { class: `bn${stalled ? ' warn' : ''}` }, 'Read-only copy of ', h('b', null, S.computer.name), ', updated ', when(S.pushedAt), '. ', stalled ? 'Autobots may be off or not publishing. ' : '', 'Make changes from the dashboard on the computer itself.'));
  else if (stalled) b.push(h('div', { class: 'bn' }, 'The runner loop has not ticked for over 30 s. It may be stuck: check the terminal running autobots.'));
  if (live && !S.hosted && S.onboarding?.needs && view.name !== 'onboarding') b.push(h('div', { class: 'bn warn' }, 'Welcome to Autobots. A few things are left before it can work: ', h('a', { href: '#onboarding' }, 'finish setup'), '.'));
  else if (live && !S.providers.some((p) => p.health.status !== 'no-key' && p.health.status !== 'disabled') && !S.engines.some((e) => e.ready)) b.push(h('div', { class: 'bn warn' }, 'No engine or AI provider is ready, so nothing can run. ', h('a', { href: '#providers' }, 'Add a provider'), '.'));
  $('#banner').replaceChildren(...b);
  if (force) saveView(view, location.hash, scrollY); // a forced render follows a click: a filter, a project, a tab
  if (!changed || dragging) return; // a drag in progress re-renders when it ends
  const root = $('#view');
  const y = scrollY;
  // Rebuilding the view empties every text box in it. Remember what was being typed and where the cursor was.
  const ae = /** @type {HTMLInputElement} */ (document.activeElement);
  const typing = root.contains(ae) && draftKey(ae) ? { key: draftKey(ae), from: ae.selectionStart, to: ae.selectionEnd } : null;
  // Filter and search boxes keep no draft (their text lives in the URL), but they must keep focus and the cursor too.
  const field = !typing && root.contains(ae) ? fieldKey(ae) : null;
  const fieldAt = field && { from: ae.selectionStart, to: ae.selectionEnd };
  // Keep keyboard focus on the same control across a rebuild, so ↑ ↓ on a project keep working.
  const fe = document.activeElement?.closest?.('.proj-row') && /** @type {HTMLElement} */ (document.activeElement);
  const keep = fe && { name: /** @type {HTMLElement} */ (fe.closest('.proj-row')).dataset.name, title: fe.classList.contains('grip') ? null : fe.title };
  const selectedTask = ae.matches('.row[data-task][tabindex]') ? ae.dataset.task : null;
  // Any control can ask to keep focus across a rebuild by naming itself in data-refocus.
  const refocusKey = root.contains(ae) ? ae.dataset?.refocus : null;
  root.replaceChildren(inSettings(view.name) ? settingsFrame(VIEWS[view.name]()) : VIEWS[view.name]());
  restoreDrafts(root);
  if (selectedTask) $(`.row[data-task="${CSS.escape(selectedTask)}"][tabindex]`, root)?.focus({ preventScroll: true });
  if (refocusKey) $(`[data-refocus="${CSS.escape(refocusKey)}"]`, root)?.focus({ preventScroll: true });
  if (typing) {
    const el = [...root.querySelectorAll('textarea, input')].find((x) => draftKey(x) === typing.key);
    if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(typing.from, typing.to); } catch { /* not selectable */ } }
  }
  if (field) {
    const el = [...root.querySelectorAll('input')].find((x) => fieldKey(x) === field);
    if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(fieldAt.from, fieldAt.to); } catch { /* not selectable */ } }
  }
  scrollTo(0, y);
  if (keep) {
    const btn = keep.title && $(`.proj-row[data-name="${CSS.escape(keep.name)}"] [title="${CSS.escape(keep.title)}"]`);
    if (btn && !btn.disabled) btn.focus({ preventScroll: true });
    else refocus(keep.name);
  }
  if (drawerId) renderDrawer(true);
}

export function route() {
  const { name, id, project, query } = parseUrl();
  view.name = name;
  applyPageQuery(name, view, query);
  watchBranches();
  if (project) view.project = project;
  if (name === 'project' && project) CMD.set?.(project);
  document.title = `${name === 'project' ? project : name === 'notfound' ? 'Page not found' : TABS.find((t) => t[0] === view.name)[1]} · Autobots`;
  paintCrumbs();
  const back = loadView().scroll[location.hash] || 0; // read before render(true) remembers this page with the old page's offset
  render(true);
  if (!S) return; // boot calls route again once the state has loaded
  scrollTo(0, back); // each page opens where you left it
  if (id && id !== drawerId && task(id)) openTask(id);
  else if (drawerId && drawerId !== id) closeDrawer();
  else if (id && !drawerId && !task(id)) setUrl(view.name, null); // task no longer exists
}
