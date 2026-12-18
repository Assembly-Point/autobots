import { appendFileSync, existsSync, readFileSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findingKey, type Finding, type Level } from './watchdog.ts';

/**
 * The watchdog's memory: when each problem appeared and when it went away, in `data/findings.jsonl`.
 * It turns "what is wrong now" into "what keeps going wrong", which `autobots insights` reports, and it lets the
 * server announce a problem once instead of every minute. Survives restarts; rotated past 2 MB.
 */

export interface FindingEvent {
  t: number;
  ev: 'open' | 'close';
  key: string;
  kind: string;
  level: Level;
  text?: string;
  task?: string;
  repo?: string;
  engine?: string;
  /** For a close: how long the problem lasted. */
  ms?: number;
}

const MAX_BYTES = 2 * 1024 * 1024;

/** Tracks open findings. Pure apart from the optional `write`, so tests can drive it with a clock. */
export class FindingTracker {
  readonly open = new Map<string, FindingEvent>();
  private write: (e: FindingEvent) => void;
  constructor(write: (e: FindingEvent) => void = () => {}, past: readonly FindingEvent[] = []) {
    this.write = write;
    for (const e of past) {
      if (e.ev === 'open') this.open.set(e.key, e);
      else this.open.delete(e.key);
    }
  }

  /** Records what appeared and what went away since the last look; returns the new ones. */
  update(fs: readonly Finding[], now: number): { opened: Finding[]; closed: FindingEvent[] } {
    const current = new Map(fs.map((f) => [findingKey(f), f]));
    const opened: Finding[] = [];
    const closed: FindingEvent[] = [];
    for (const [key, f] of current) {
      if (this.open.has(key)) continue;
      const e: FindingEvent = { t: now, ev: 'open', key, kind: f.kind, level: f.level, text: f.text, ...(f.task ? { task: f.task } : {}), ...(f.repo ? { repo: f.repo } : {}), ...(f.engine ? { engine: f.engine } : {}) };
      this.open.set(key, e);
      this.write(e);
      opened.push(f);
    }
    for (const [key, o] of [...this.open]) {
      if (current.has(key)) continue;
      const e: FindingEvent = { t: now, ev: 'close', key, kind: o.kind, level: o.level, ms: now - o.t, ...(o.task ? { task: o.task } : {}), ...(o.repo ? { repo: o.repo } : {}), ...(o.engine ? { engine: o.engine } : {}) };
      this.open.delete(key);
      this.write(e);
      closed.push(e);
    }
    return { opened, closed };
  }
}

export function findingsFile(home: string) {
  return join(home, 'findings.jsonl');
}

export function readFindingEvents(home: string): FindingEvent[] {
  const f = findingsFile(home);
  if (!existsSync(f)) return [];
  const out: FindingEvent[] = [];
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    if (!line) continue;
    try {
      out.push(JSON.parse(line) as FindingEvent);
    } catch {
      /* a line cut by a crash */
    }
  }
  return out;
}

export function appendFindingEvent(home: string, e: FindingEvent) {
  const f = findingsFile(home);
  try {
    if (existsSync(f) && statSync(f).size > MAX_BYTES) renameSync(f, `${f}.1`);
    appendFileSync(f, JSON.stringify(e) + '\n');
  } catch {
    /* the log is a convenience; never let it stop the server */
  }
}

export interface Recurring {
  kind: string;
  /** What it is about: an engine, a project, or nothing. */
  about: string;
  times: number;
  /** Total minutes it was open, for the ones that closed. */
  openMin: number;
  last: number;
}

/**
 * Problems that keep coming back in the window: grouped by kind and by the engine (stalls) or the project
 * (everything else), at least `min` times.
 */
export function recurring(events: readonly FindingEvent[], now: number, days = 7, min = 3): Recurring[] {
  const since = now - days * 24 * 60 * 60_000;
  const by = new Map<string, Recurring>();
  for (const e of events) {
    if (e.t < since || e.level === 'info') continue;
    const about = e.engine ?? e.repo ?? '';
    const k = `${e.kind}|${about}`;
    const r = by.get(k) ?? { kind: e.kind, about, times: 0, openMin: 0, last: 0 };
    if (e.ev === 'open') (r.times++, (r.last = Math.max(r.last, e.t)));
    else r.openMin += Math.round((e.ms ?? 0) / 60_000);
    by.set(k, r);
  }
  return [...by.values()].filter((r) => r.times >= min).sort((a, b) => b.times - a.times);
}

const WHAT: Record<string, string> = {
  stalled: 'agents stalled',
  'loop-stalled': 'the scheduler got stuck',
  'no-engine': 'no engine could take the queue',
  'ci-failing': 'CI failed on the default branch',
  'deploy-failed': 'a deploy failed',
  blocked: 'tasks got blocked',
  'queued-long': 'tasks waited over 6 hours',
  'running-no-attempt': 'a task was running with no attempt',
};

/** As findings, so `insights` lists them with the others. */
export function recurringFindings(rs: readonly Recurring[], days: number): Finding[] {
  return rs.map((r) => ({
    level: 'warn' as const,
    kind: 'recurring-problem',
    text: `In the last ${days} days ${WHAT[r.kind] ?? r.kind}${r.about ? ` (${r.about})` : ''} ${r.times} times${r.openMin ? `, ${r.openMin} min in all` : ''}.`,
  }));
}
