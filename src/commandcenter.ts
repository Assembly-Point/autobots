import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Insights } from './insights.ts';
import type { State, Task } from './types.ts';
import { repoRank } from './util.ts';
import { ago, diagnose, overview, type EngineView, type Finding, type Level } from './watchdog.ts';

/**
 * The command center's view of one autobots: read live from the server, or from data/state.json when the server is
 * down (so "is it alive, and what was it doing" still has an answer). Formatting is pure, for tests.
 */

export interface Snapshot {
  source: 'live' | 'disk';
  now: number;
  tasks: Task[];
  paused: boolean;
  tickAt: number | null;
  startedAt: number | null;
  pollMs: number;
  engines: EngineView[];
  timing: Record<string, { avgMs: number; n: number }>;
  /** Project names in scheduling order (manual order first), for the queue. */
  repoOrder: string[];
  /** The server's version and commit, when it answered. */
  version?: string;
  commit?: string;
}

/** The parts of GET /api/state the command center reads. */
export interface LiveState {
  now: number;
  computer: { tickAt: number; startedAt: number; paused: boolean };
  tasks: Task[];
  engines: EngineView[];
  timing: Record<string, { avgMs: number; n: number }>;
  manualOrder: boolean;
  repos: { name: string }[];
}

export function fromLive(s: LiveState, pollMs: number, health?: { version?: string; commit?: string }): Snapshot {
  return {
    source: 'live',
    now: s.now,
    tasks: s.tasks,
    paused: s.computer.paused,
    tickAt: s.computer.tickAt,
    startedAt: s.computer.startedAt,
    pollMs,
    engines: s.engines,
    timing: s.timing ?? {},
    repoOrder: s.manualOrder ? s.repos.map((r) => r.name) : [],
    ...(health?.version ? { version: health.version } : {}),
    ...(health?.commit ? { commit: health.commit } : {}),
  };
}

/** Read-only: never creates, moves or rewrites state.json (the Store class repairs files; this must not). */
export function fromDisk(home: string, now: number, pollMs: number): Snapshot {
  const file = join(home, 'state.json');
  let st: Partial<State> = {};
  if (existsSync(file)) {
    try {
      st = JSON.parse(readFileSync(file, 'utf8')) as Partial<State>;
    } catch {
      /* unreadable: show it as empty; the server repairs it at start */
    }
  }
  return { source: 'disk', now, tasks: st.tasks ?? [], paused: !!st.paused, tickAt: null, startedAt: null, pollMs, engines: [], timing: {}, repoOrder: st.repoOrder ?? [] };
}

export function findingsOf(s: Snapshot): Finding[] {
  return diagnose({ now: s.now, tasks: s.tasks, paused: s.paused, serverUp: s.source === 'live', tickAt: s.tickAt, pollMs: s.pollMs, engines: s.engines, timing: s.timing });
}

const MARK: Record<Level, string> = { crit: '!!', warn: '! ', info: '  ' };

export function formatFindings(fs: readonly Finding[], max = 30): string[] {
  if (!fs.length) return ['All clear: nothing stalled, failing or waiting on you.'];
  const out = fs.slice(0, max).map((f) => `${MARK[f.level]} ${f.text}${f.fix ? `\n     → ${f.fix}` : ''}`);
  if (fs.length > max) out.push(`   …and ${fs.length - max} more (autobots status --json for all).`);
  return out;
}

export function formatStatus(s: Snapshot, fs: readonly Finding[]): string[] {
  const o = overview(s.tasks, s.now);
  const head = s.source === 'live'
    ? `autobots is running${s.version ? ` ${s.version}` : ''}${s.commit ? ` (${s.commit})` : ''}, up ${ago(s.now - (s.startedAt ?? s.now))}, last tick ${s.tickAt ? `${ago(s.now - s.tickAt)} ago` : 'never'}${s.paused ? ', PAUSED' : ''}.`
    : 'autobots is NOT running. Read from data/state.json on disk.';
  const counts = `${o.running} running · ${o.queued} queued · ${o.blocked} blocked · ${o.inbox} in inbox · ${o.delivered24h} delivered in 24 h`;
  const crit = fs.filter((f) => f.level === 'crit').length;
  const warn = fs.filter((f) => f.level === 'warn').length;
  const tally = crit || warn ? `${crit} critical, ${warn} warning${warn === 1 ? '' : 's'}` : 'no problems';
  const running = s.tasks.filter((t) => t.status === 'running').map((t) => {
    const a = t.attempts.at(-1);
    return `   ▸ ${t.id}  ${t.repo}  ${t.title.slice(0, 60)}  [${a?.engine ?? '?'}${t.phase ? `, ${t.phase.slice(0, 40)}` : ''}${a && !a.endedAt ? `, ${ago(s.now - a.startedAt)}` : ''}]`;
  });
  return [head, counts, ...running, '', `Findings (${tally}):`, ...formatFindings(fs)];
}

/** The queue in the order the scheduler takes it (priority, then project order, then age), with why each one waits. */
export function queueOrder(s: Pick<Snapshot, 'tasks' | 'repoOrder'>): Task[] {
  const order = s.repoOrder.length ? s.repoOrder : undefined;
  return s.tasks.filter((t) => t.status === 'queued').sort((a, b) => a.priority - b.priority || repoRank(order, a.repo) - repoRank(order, b.repo) || a.created - b.created);
}

export function formatQueue(s: Snapshot): string[] {
  const q = queueOrder(s);
  const lines = q.map((t, i) => `${String(i + 1).padStart(3)}. ${t.id}  p${t.priority}  ${t.repo.padEnd(20).slice(0, 20)} ${t.title.slice(0, 56).padEnd(56)} ${ago(s.now - t.created)} old${t.phase ? `\n       ${t.phase.slice(0, 200)}` : ''}`);
  const retry = s.tasks.filter((t) => t.status === 'blocked' && t.retryAt).sort((a, b) => a.retryAt! - b.retryAt!);
  if (retry.length) lines.push('', 'Coming back by themselves:', ...retry.map((t) => `     ${t.id}  ${t.repo.padEnd(20).slice(0, 20)} ${t.title.slice(0, 56)}  in ${ago(t.retryAt! - s.now)}`));
  const inbox = s.tasks.filter((t) => t.status === 'inbox').length;
  if (inbox) lines.push('', `${inbox} more ${inbox === 1 ? 'waits' : 'wait'} in the inbox for approval: autobots approve <id>`);
  return q.length || retry.length ? lines : ['The queue is empty.', ...lines];
}

export function formatInsights(x: Insights): string[] {
  const out = [`Last ${x.days} days, ${x.attempts} attempt${x.attempts === 1 ? '' : 's'}.`];
  if (x.engines.length) {
    out.push('', 'Engines (delivered / finished, median minutes):');
    for (const e of x.engines) out.push(`   ${e.engine.padEnd(14)} ${e.rate === null ? '   -' : `${String(Math.round(e.rate * 100)).padStart(3)}%`}  ${e.delivered}/${e.delivered + e.failed}  ${e.medianMin ?? '-'} min  (${e.attempts} attempts)`);
  }
  if (x.slowStages.length) {
    out.push('', 'Where the time goes (average per stage):');
    for (const s of x.slowStages) out.push(`   ${s.label.padEnd(28).slice(0, 28)} ${s.avgMin} min  (${s.n}×)`);
  }
  const fs = x.findings;
  out.push('', fs.length ? 'Recurring problems and suggestions:' : 'No recurring problems found.');
  if (fs.length) out.push(...formatFindings(fs, 40));
  return out;
}
