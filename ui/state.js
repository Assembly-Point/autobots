// @ts-check
// Shared page state: the runner state S, connection status, and labels for statuses, engines and switches.
import { h, ico } from './lib/dom.js';

// ───────── state ─────────
/** The runner's state, as /api/state and the event stream send it (see src/server.ts). Null until the first one arrives. @type {any} */
export let S = null;
export const HOSTED_POLL_MS = 30_000;
/** The runner publishes at most every 2 minutes, so a copy older than this means it stopped. */
export const HOSTED_STALE_MS = 10 * 60_000;
export let live = false;
export const pageStart = Date.now();
/** @type {number | null} */
export let lostAt = null; // when the event stream last dropped (null while connected)
export let lastOkAt = 0; // last time a state update arrived
// Other modules cannot assign these bindings, so they change them through these.
/** Replace the whole runner state. */
export function setS(s) { S = s; }
/** @param {boolean} on */
export function setLive(on) { live = on; }
/** @param {number | null} t */
export function setLostAt(t) { lostAt = t; }
/** @param {number} t */
export function setLastOkAt(t) { lastOkAt = t; }
export const openKeys = new Set();
/** "Needs you to <action>" for a blocked task or report, with the reason under it; older runners send only a note. */
export const askLine = (x) => (x.ask ? `Needs you to ${x.ask.to}` : 'Needs you');
export const askWhy = (x) => x.ask?.why || x.note;
/** A delivered task whose merge failed: it shipped to a branch or PR, but still needs you to merge it. */
export const mergeFailed = (x) => x.status === 'delivered' && !x.merged && /^Merge failed/.test(x.note || '');
export const STATUS = { inbox: 'Inbox', queued: 'Queued', running: 'Running', delivered: 'Delivered', blocked: 'Blocked', cancelled: 'Cancelled', planning: 'Planning', active: 'In progress', done: 'Done', attention: 'Needs you', failed: 'Failed', skipped: 'Skipped', error: 'Error' };
export const badge = (s) => h('span', { class: `st s-${s}` }, ico(s, s === 'running' || s === 'planning' ? 'spin' : '', 12), STATUS[s] || s);
export const task = (id) => S.tasks.find((t) => t.id === id);
// A delivered task says how it landed: merged into the default branch, a pull request, or a branch.
export function taskBadge(t) {
  // t.merged is recorded when a change reaches the default branch (by autobots or by the Merge button).
  if (t.merged) return h('span', { class: 'st s-delivered merged', title: `Merged into ${t.merged.branch || 'main'}${t.merged.commit ? ' as ' + t.merged.commit.slice(0, 7) : ''}${t.merged.by === 'you' ? ' by you' : ''}` }, ico('done', '', 12), 'Merged');
  // Queued again after its engine kept failing: a green "Queued" read as calm waiting, so it says it is retrying.
  // While the runner is paused nothing retries, so "Retrying" would be untrue.
  if (retryingTask(t) && S?.computer?.paused) return h('span', { class: 'st s-active', title: 'Its engine kept failing. It tries again once you press Resume, or open it to move it to another engine.' }, ico('queued', '', 12), 'Retry on resume');
  if (retryingTask(t)) return h('span', { class: 'st s-active', title: 'Its engine keeps failing, so autobots tries again later on its own. Open it to move it to another engine.' }, ico('queued', '', 12), 'Retrying');
  if (t.status !== 'delivered') return badge(t.status);
  const a = [...t.attempts].reverse().find((x) => x.outcome === 'delivered');
  const base = S?.repos?.find((r) => r.name === t.repo)?.defaultBranch || 'main';
  const how = a?.delivered === 'merge' ? ['Merged', `Merged into ${base}${a.commit ? ' as ' + a.commit.slice(0, 7) : ''}`] : a?.delivered === 'pr' ? ['PR open', 'Delivered as a pull request, not merged yet'] : a?.delivered === 'branch' ? ['On branch', `Left on branch ${a.branch || ''}, not merged`] : null;
  if (!how) return badge(t.status);
  return h('span', { class: `st s-delivered${a.delivered === 'merge' ? ' merged' : ''}`, title: how[1] }, ico(a.delivered === 'merge' ? 'done' : 'delivered', '', 12), how[0]);
}
/** A queued task whose last finished attempt was an engine error, on the engine it will use again. */
export const retryingTask = (t) => {
  const last = t.status === 'queued' ? t.attempts?.at(-1) : null;
  // Moved to another engine since: it waits for its first turn there.
  return last?.outcome === 'engine-error' && (!t.engine || t.engine === last.engine);
};
export const isOpen = (t) => ['inbox', 'queued', 'running'].includes(t.status);
export const byNew = (a, b) => b.updated - a.updated;

// What autobots may do on its own in each project. Every switch is on until you turn it off (Merge follows the config file's `deliver`);
// the runner keeps them in state.json, next to the order. Keys match ProjectSwitch in src/types.ts.
export const SWITCHES = [
  ['ideas', 'Ideas', 'Generate ideas: scouts propose changes for this project and queue the best one'],
  ['goals', 'Goals', 'Goals you type in the chat box are planned for this project'],
  ['files', 'Task files', 'Unchecked items in this project’s task files become tasks'],
  ['ci', 'CI fixes', 'A failing CI workflow, or checks that already fail on the default branch, become a fix task'],
  ['run', 'Run tasks', 'Queued tasks start. Off pauses the project: tasks wait, running ones finish'],
  ['merge', 'Merge', 'Merge to main: a finished task is merged into the default branch as the last step, only once its checks pass. Off, or whenever checks are missing or failing, the merge conflicts or there is no default branch to merge into, the change waits on its own branch'],
];
export const SWITCH_SAID = { ideas: 'Idea generation', goals: 'Goal planning', files: 'Task files', ci: 'CI fixes', run: 'Running tasks', merge: 'Merge to main' };
export const switchOn = (r, k) => r.switches?.[k] !== false;

/**
 * How each engine is shown. The id stays what config and retries use; this is only the label.
 * `api` and `bionic` are both autobots' own agent loop (file tools, code search, tests); they differ in which models they call.
 */
const ENGINES = {
  claude: { icon: 'sparkle', name: 'Claude Code', what: 'Anthropic’s CLI on this computer' },
  codex: { icon: 'spiral', name: 'Codex', what: 'OpenAI’s CLI on this computer' },
  antigravity: { icon: 'planet', name: 'Antigravity', what: 'Google’s CLI on this computer' },
  bionic: { icon: 'monitor', name: 'Bionic', what: 'built-in agent on this computer’s own model' },
  api: { icon: 'globe', name: 'Autobots agent', what: 'built-in agent on the model providers below' },
  outside: { icon: 'handshake', name: 'Fixed outside autobots', what: 'a fix from a copied prompt, found by its Autobots-Task line' },
};
export const engineInfo = (id) => ENGINES[id] || { icon: 'tool', name: id ? id[0].toUpperCase() + id.slice(1) : '?', what: 'custom command' };
export const engineName = (id) => engineInfo(id).name;

/** vvd-icons names, drawn with ico(). */
export const PROVIDER_ICONS = { bionic: 'monitor', groq: 'bolt', cerebras: 'brain', nvidia: 'square', gemini: 'sparkle', mistral: 'wind', zai: 'hexagon', openrouter: 'shuffle', cloudflare: 'cloud', deepseek: 'whale', anthropic: 'sparkle', ollama: 'llama', ollamacloud: 'llama', modelscope: 'telescope', siliconflow: 'rock', requesty: 'compass', meganova: 'star', pollinations: 'bee', github: 'octopus' };
/** Seconds between the connection help's own tries to reach the runner. */
export const RETRY_EVERY = 10;
