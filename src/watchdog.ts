import type { Attempt, Task } from './types.ts';

/**
 * The command center's watchdog: what is wrong right now, from the task list and the runner's heartbeat.
 * Pure (no I/O, the clock is passed in), so `autobots status`, the ops MCP tools and the tests all agree.
 */

export type Level = 'crit' | 'warn' | 'info';

export interface Finding {
  level: Level;
  /** Stable id of the rule, for scripts and for "is this new since the last look" (see `findingKey`). */
  kind: string;
  text: string;
  task?: string;
  repo?: string;
  /** The engine involved (a stalled attempt), so recurring stalls can be pinned on one engine. */
  engine?: string;
  /** The exact command that fixes or looks into it, when there is one. */
  fix?: string;
  /** How long the problem has lasted (a stall, a wait in the queue), for a UI that words it itself. */
  for?: number;
}

export interface EngineView {
  name: string;
  ready: boolean;
  reason: string | null;
  holdUntil: number | null;
  inOrder: boolean;
}

export interface WatchInput {
  now: number;
  tasks: readonly Task[];
  paused: boolean;
  /** Whether the autobots server answered. false = we are reading data/state.json from disk. */
  serverUp: boolean;
  /** The scheduler's last tick (ms), or null when unknown (server down). */
  tickAt: number | null;
  pollMs: number;
  engines?: readonly EngineView[];
  /** Average duration per stage key, from finished attempts (the dashboard's `timing`). */
  timing?: Record<string, { avgMs: number; n: number }>;
}

export interface WatchOptions {
  /** A running attempt with no progress for this long is stalled (default 20 minutes), unless its stage usually takes longer. */
  stallMs?: number;
  /** A queued task waiting longer than this is flagged (default 6 hours). */
  queuedMs?: number;
  /** A pull request left unmerged longer than this is flagged (default 2 days). */
  unmergedMs?: number;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** "3 min", "2 h 5 min", "4 days": short, for terminal lines. */
export function ago(ms: number): string {
  if (ms < MIN) return `${Math.max(0, Math.round(ms / 1000))} s`;
  const m = Math.round(ms / MIN);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
  return `${Math.floor(h / 24)} days`;
}

const short = (s: string, n = 70) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** The attempt in progress, if the task has one. */
export function openAttempt(t: Task): Attempt | undefined {
  const a = t.attempts.at(-1);
  return a && !a.endedAt ? a : undefined;
}

/** The newest sign of life of a running attempt: its start, any stage start or end, or the task's own update. */
export function lastProgress(t: Task, a: Attempt): number {
  let last = Math.max(a.startedAt, t.updated);
  for (const s of a.steps ?? []) last = Math.max(last, s.startedAt ?? 0, s.endedAt ?? 0);
  return last;
}

/** The stage an attempt is in now. */
export function currentStep(a: Attempt) {
  return a.steps?.find((s) => s.state === 'running');
}

const ORDER: Record<Level, number> = { crit: 0, warn: 1, info: 2 };

export function diagnose(w: WatchInput, o: WatchOptions = {}): Finding[] {
  const stallMs = o.stallMs ?? 20 * MIN;
  const queuedMs = o.queuedMs ?? 6 * HOUR;
  const unmergedMs = o.unmergedMs ?? 2 * DAY;
  const out: Finding[] = [];
  const { now, tasks } = w;

  // ── the orchestrator itself ──
  if (!w.serverUp) {
    out.push({ level: 'crit', kind: 'orchestrator-down', text: 'autobots is not running: nothing is scheduled, merged or deployed.', fix: 'npm run up' });
  } else if (w.paused) {
    out.push({ level: 'info', kind: 'paused', text: 'The runner is paused: running tasks finish, nothing new starts.', fix: 'autobots resume' });
  } else if (w.tickAt !== null) {
    // The loop ticks every pollMs; a tick can wait on a slow pass, so allow ten of them and at least two minutes.
    const late = now - w.tickAt;
    if (!w.tickAt || late > Math.max(2 * MIN, 10 * w.pollMs)) {
      out.push({ level: 'crit', kind: 'loop-stalled', text: w.tickAt ? `The scheduler has not ticked for ${ago(late)}: the server answers but the loop is stuck.` : 'The scheduler has not ticked since the server started.', fix: 'restart autobots (Ctrl+C, then npm run up)' });
    }
  }

  // ── running work ──
  for (const t of tasks.filter((x) => x.status === 'running')) {
    const a = openAttempt(t);
    if (!a) {
      out.push({ level: 'warn', kind: 'running-no-attempt', task: t.id, repo: t.repo, text: `"${short(t.title)}" is marked running but has no attempt in progress.`, fix: `autobots why ${t.id}` });
      continue;
    }
    if (!w.serverUp) {
      out.push({ level: 'warn', kind: 'interrupted', task: t.id, repo: t.repo, text: `"${short(t.title)}" was running when autobots stopped; it is queued again at the next start.`, fix: 'npm run up' });
      continue;
    }
    const step = currentStep(a);
    const usual = step ? w.timing?.[step.key] : undefined;
    // A stage that usually takes long gets three times its average before it counts as stalled.
    const limit = Math.max(stallMs, usual && usual.n >= 3 ? 3 * usual.avgMs : 0);
    const quiet = now - lastProgress(t, a);
    if (quiet > limit) {
      out.push({
        level: quiet > 2 * limit ? 'crit' : 'warn',
        kind: 'stalled',
        for: quiet,
        task: t.id,
        repo: t.repo,
        engine: a.engine,
        text: `"${short(t.title)}" shows no progress for ${ago(quiet)}${step ? ` in "${step.label}"` : ''} (${a.engine}, attempt ${a.n}).`,
        fix: `autobots logs ${t.id}`,
      });
    }
  }

  // ── engines ──
  const engines = (w.engines ?? []).filter((e) => e.inOrder);
  const queued = tasks.filter((t) => t.status === 'queued');
  if (w.serverUp && engines.length && queued.length && !engines.some((e) => e.ready)) {
    const back = Math.min(...engines.map((e) => e.holdUntil ?? Infinity));
    out.push({ level: 'crit', kind: 'no-engine', text: `${queued.length} queued but every engine is out (${engines.map((e) => `${e.name}: ${e.reason ?? 'unavailable'}`).join('; ')}).${Number.isFinite(back) ? ` First back in ${ago(back - now)}.` : ''}`, fix: 'autobots doctor' });
  } else {
    // Only engines paused for a while (limits, errors): a CLI that is not installed is doctor's business, not news.
    for (const e of engines.filter((x) => !x.ready && x.holdUntil && x.holdUntil > now)) out.push({ level: 'info', kind: 'engine-out', text: `Engine ${e.name} is out: ${e.reason ?? 'unavailable'}, back in ${ago(e.holdUntil! - now)}.` });
  }

  // ── waiting work ──
  for (const t of queued) {
    const waited = now - t.updated;
    if (waited > queuedMs) out.push({ level: 'warn', kind: 'queued-long', for: waited, task: t.id, repo: t.repo, text: `"${short(t.title)}" has waited ${ago(waited)} in the queue${t.phase ? `: ${t.phase}` : ''}.`, fix: 'autobots queue' });
  }
  for (const t of tasks.filter((x) => x.status === 'blocked')) {
    const auto = t.retryAt && t.retryAt > now;
    out.push({
      level: auto ? 'info' : 'warn',
      kind: auto ? 'blocked-retrying' : 'blocked',
      task: t.id,
      repo: t.repo,
      text: auto ? `"${short(t.title)}" is blocked, retried by itself in ${ago(t.retryAt! - now)}.` : `"${short(t.title)}" is blocked and needs you${t.note ? `: ${short(t.note, 90)}` : '.'}`,
      fix: `autobots why ${t.id}`,
    });
  }
  const inbox = tasks.filter((t) => t.status === 'inbox');
  if (inbox.length) {
    const oldest = Math.min(...inbox.map((t) => t.created));
    out.push({ level: now - oldest > 3 * DAY ? 'warn' : 'info', kind: 'inbox', text: `${inbox.length} task${inbox.length === 1 ? '' : 's'} wait${inbox.length === 1 ? 's' : ''} in the inbox for approval (oldest ${ago(now - oldest)}).`, fix: 'autobots tasks' });
  }

  // ── builds and delivery ──
  const ciRepos = new Map<string, Task[]>();
  for (const t of tasks) if (t.source === 'ci' && ['inbox', 'queued', 'running', 'blocked'].includes(t.status)) ciRepos.set(t.repo, [...(ciRepos.get(t.repo) ?? []), t]);
  for (const [repo, ts] of ciRepos) out.push({ level: ts.some((t) => t.status === 'blocked') ? 'crit' : 'warn', kind: 'ci-failing', repo, task: ts[0]!.id, text: `CI is failing on ${repo}'s default branch (${ts.map((t) => `${t.id} ${t.status}`).join(', ')}).`, fix: `autobots why ${ts[0]!.id}` });
  for (const t of tasks) {
    if (t.deploy?.state === 'failed' && !t.deploy.fixTask) out.push({ level: 'crit', kind: 'deploy-failed', task: t.id, repo: t.repo, text: `The deploy of "${short(t.title)}" failed${t.deploy.reason ? `: ${short(t.deploy.reason, 90)}` : ''}.`, fix: `autobots why ${t.id}` });
    const a = t.attempts.at(-1);
    // A pull request was meant to be opened but was not (no gh, or gh failed): the branch waits with nobody told about it.
    const noPr = a?.delivered === 'branch' && /install gh to open PRs|gh pr create failed/.test(a.reason ?? t.note ?? '');
    if (t.status === 'delivered' && !t.merged && !t.deploy && (a?.delivered === 'pr' || noPr) && now - (a!.endedAt ?? t.updated) > unmergedMs) {
      const age = ago(now - (a!.endedAt ?? t.updated));
      out.push({ level: 'info', kind: 'unmerged', task: t.id, repo: t.repo, text: noPr ? `"${short(t.title)}" was pushed to ${a!.branch ?? 'its branch'} ${age} ago, but no pull request was opened. Open one from the task.` : `"${short(t.title)}" was delivered ${age} ago and its pull request is not merged${a!.prUrl ? `: ${a!.prUrl}` : ''}.` });
    }
  }

  return out.sort((x, y) => ORDER[x.level] - ORDER[y.level]);
}

/** One key per finding, stable across looks, so a watcher only announces what is new. */
export function findingKey(f: Finding): string {
  return `${f.kind}:${f.task ?? f.repo ?? ''}`;
}

export interface Overview {
  running: number;
  queued: number;
  blocked: number;
  inbox: number;
  delivered24h: number;
}

export function overview(tasks: readonly Task[], now: number): Overview {
  const n = (s: Task['status']) => tasks.filter((t) => t.status === s).length;
  return { running: n('running'), queued: n('queued'), blocked: n('blocked'), inbox: n('inbox'), delivered24h: tasks.filter((t) => t.status === 'delivered' && t.updated > now - DAY).length };
}

/** The kinds a task row shows as "stuck": work that looks alive (a spinner, a queue slot) but is not moving. */
const STUCK = new Set(['stalled', 'queued-long', 'running-no-attempt']);

/** Per task id, why it looks stuck and for how long: the dashboard's state frame carries this to the rows. */
export function stuckTasks(fs: readonly Finding[]): Record<string, { kind: string; for?: number }> {
  const out: Record<string, { kind: string; for?: number }> = {};
  for (const f of fs) if (f.task && STUCK.has(f.kind)) out[f.task] = { kind: f.kind, ...(f.for !== undefined ? { for: f.for } : {}) };
  return out;
}
