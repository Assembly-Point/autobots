import type { Attempt, Outcome, Task } from './types.ts';
import type { Finding } from './watchdog.ts';

/**
 * Recurring inefficiencies, from the attempt history: engines that keep failing, checks that keep breaking,
 * tasks that churn, stages that are slow, and which engine to escalate a stuck task to. Pure, like watchdog.ts.
 * Every number comes from attempts recorded on this computer; nothing here is an estimate.
 */

const DAY = 24 * 60 * 60_000;
const FAILED: readonly Outcome[] = ['engine-error', 'verify-failed', 'conflict', 'no-change'];

export interface EngineRecord {
  engine: string;
  attempts: number;
  delivered: number;
  failed: number;
  /** delivered / (delivered + failed); cancelled and interrupted attempts say nothing about the engine. */
  rate: number | null;
  /** Median minutes of a finished attempt. */
  medianMin: number | null;
}

export interface Insights {
  days: number;
  attempts: number;
  engines: EngineRecord[];
  findings: Finding[];
  /** Slowest stages by average, from the same window. */
  slowStages: { key: string; label: string; avgMin: number; n: number }[];
  escalations: Escalation[];
  /** Tasks that would fix a recurring failure once, for `autobots insights --propose` (they go to the inbox). */
  proposals: Proposal[];
}

export interface Proposal {
  repo: string;
  /** Stable, so the same problem is never proposed twice (the runner remembers every key it saw). */
  key: string;
  prompt: string;
}

export interface Escalation {
  task: string;
  title: string;
  tried: string[];
  to: string;
  why: string;
}

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/**
 * Makes failure reasons comparable: numbers, hashes, paths and quoted names vary from one run to the next while
 * the failure is the same.
 */
export function normalizeReason(s: string): string {
  return s
    .toLowerCase()
    .replace(/[a-z]:\\[^\s"']+|\/[^\s"']*\/[^\s"']+/g, '<path>')
    .replace(/\b[0-9a-f]{7,40}\b/g, '<hash>')
    .replace(/\d+(\.\d+)?/g, '<n>')
    .replace(/"[^"]*"|'[^']*'|`[^`]*`/g, '<q>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

export function engineRecords(attempts: readonly Attempt[]): EngineRecord[] {
  const by = new Map<string, Attempt[]>();
  for (const a of attempts) by.set(a.engine, [...(by.get(a.engine) ?? []), a]);
  return [...by.entries()]
    .map(([engine, as]) => {
      const delivered = as.filter((a) => a.outcome === 'delivered').length;
      const failed = as.filter((a) => a.outcome && FAILED.includes(a.outcome)).length;
      const mins = as.filter((a) => a.endedAt).map((a) => (a.endedAt! - a.startedAt) / 60_000);
      const med = median(mins);
      return { engine, attempts: as.length, delivered, failed, rate: delivered + failed ? delivered / (delivered + failed) : null, medianMin: med === null ? null : Math.round(med * 10) / 10 };
    })
    .sort((a, b) => b.attempts - a.attempts);
}

export interface InsightOptions {
  days?: number;
  /** Engines that can take work now; escalations only suggest these. Unset = every engine seen in the history. */
  ready?: readonly string[];
}

export function insights(tasks: readonly Task[], now: number, o: InsightOptions = {}): Insights {
  const days = o.days ?? 14;
  const since = now - days * DAY;
  const pairs = tasks.flatMap((t) => t.attempts.filter((a) => a.startedAt >= since).map((a) => ({ t, a })));
  const attempts = pairs.map((p) => p.a);
  const engines = engineRecords(attempts);
  const findings: Finding[] = [];

  // An engine that fails most of what it is given wastes a slot and a quota on every task it picks up.
  for (const e of engines) {
    if (e.rate !== null && e.delivered + e.failed >= 5 && e.rate < 0.4) {
      findings.push({ level: 'warn', kind: 'engine-weak', text: `${e.engine} delivered ${e.delivered} of ${e.delivered + e.failed} finished attempts (${Math.round(e.rate * 100)}%) in ${days} days.`, fix: 'move it down the engine order in Settings, or autobots escalate <id>' });
    }
  }

  // The same check or the same error across several tasks is one problem, not several.
  const groups = new Map<string, { repo: string; label: string; check?: string; reason?: string; tasks: Set<string>; n: number }>();
  for (const { t, a } of pairs) {
    if (!a.outcome || !FAILED.includes(a.outcome) || a.outcome === 'no-change') continue;
    if (a.preexisting) continue; // fails on the base too: already its own problem (a CI task), not this attempt's
    const label = a.failedCheck ? `check "${a.failedCheck}"` : a.reason ? `"${a.reason}"` : '';
    if (!label) continue;
    const key = `${t.repo}|${a.failedCheck ? `c:${a.failedCheck}` : `r:${normalizeReason(a.reason!)}`}`;
    const g = groups.get(key) ?? { repo: t.repo, label, ...(a.failedCheck ? { check: a.failedCheck } : { reason: normalizeReason(a.reason!) }), tasks: new Set<string>(), n: 0 };
    g.tasks.add(t.id);
    g.n++;
    groups.set(key, g);
  }
  const proposals: Proposal[] = [];
  for (const g of groups.values()) {
    if (g.tasks.size < 3) continue;
    findings.push({ level: 'warn', kind: 'recurring-failure', repo: g.repo, text: `${g.repo}: ${g.label} stopped ${g.n} attempts across ${g.tasks.size} tasks. Fixing it once may unblock them all.`, fix: 'autobots insights --propose' });
    const ids = [...g.tasks].slice(0, 8).join(', ');
    proposals.push({
      repo: g.repo,
      key: `insight:${g.repo}:${g.check ? `check:${g.check}` : `reason:${g.reason}`}`.slice(0, 200),
      prompt: g.check
        ? `The check \`${g.check}\` stopped ${g.n} attempts across ${g.tasks.size} tasks (${ids}). Find out why it fails or is flaky for changes in this project, and fix the root cause so it passes reliably. Do not skip, disable or loosen any test or check.`
        : `${g.n} attempts across ${g.tasks.size} tasks (${ids}) failed the same way: ${g.label}. Find the root cause in this project and fix it, so tasks stop failing on it. Do not skip, disable or loosen any test or check.`,
    });
  }

  // Churn: many attempts and still nothing delivered.
  for (const t of tasks) {
    if (t.status === 'delivered' || t.status === 'cancelled') continue;
    const mine = t.attempts.slice(t.epoch ?? 0);
    const failed = mine.filter((a) => a.outcome && FAILED.includes(a.outcome));
    if (failed.length >= 3) findings.push({ level: 'warn', kind: 'churn', task: t.id, repo: t.repo, text: `"${t.title.slice(0, 60)}" failed ${failed.length} attempts in a row (${[...new Set(failed.map((a) => a.engine))].join(', ')}).`, fix: `autobots why ${t.id}` });
    const nochange = mine.filter((a) => a.outcome === 'no-change').length;
    if (nochange >= 2) findings.push({ level: 'info', kind: 'vague-task', task: t.id, repo: t.repo, text: `"${t.title.slice(0, 60)}" ended with no change ${nochange} times: the request may be unclear or already done.`, fix: `autobots why ${t.id}` });
  }

  // Slow stages: where the time goes.
  const stage = new Map<string, { label: string; total: number; n: number }>();
  for (const a of attempts) for (const s of a.steps ?? []) {
    if (s.state !== 'done' || !s.startedAt || !s.endedAt) continue;
    const x = stage.get(s.key) ?? { label: s.label, total: 0, n: 0 };
    x.total += s.endedAt - s.startedAt;
    x.n++;
    stage.set(s.key, x);
  }
  const slowStages = [...stage.entries()]
    .map(([key, x]) => ({ key, label: x.label, avgMin: Math.round((x.total / x.n / 60_000) * 10) / 10, n: x.n }))
    .sort((a, b) => b.avgMin - a.avgMin)
    .slice(0, 5);

  const escalations = suggestEscalations(tasks, engines, o.ready);
  for (const e of escalations) findings.push({ level: 'info', kind: 'escalate', task: e.task, text: `"${e.title.slice(0, 60)}": try ${e.to} (${e.why}).`, fix: `autobots escalate ${e.task} ${e.to}` });

  return { days, attempts: attempts.length, engines, findings, slowStages, escalations, proposals };
}

/**
 * For each blocked or churning task: the engine to try next. Only engines it has not tried, ranked by their delivery
 * rate here (at least 3 finished attempts to be ranked), so "better" means "has delivered more often on this computer".
 */
export function suggestEscalations(tasks: readonly Task[], records: readonly EngineRecord[], ready?: readonly string[]): Escalation[] {
  const pool = (ready ?? records.map((r) => r.engine)).map((name) => ({ name, rec: records.find((r) => r.engine === name) }));
  const ranked = pool.sort((a, b) => score(b.rec) - score(a.rec));
  const out: Escalation[] = [];
  for (const t of tasks) {
    if (t.status !== 'blocked') continue;
    const tried = [...new Set(t.attempts.slice(t.epoch ?? 0).map((a) => a.engine))];
    if (!tried.length) continue;
    const next = ranked.find((c) => !tried.includes(c.name));
    if (!next) continue;
    const r = next.rec;
    const why = r && r.rate !== null && r.delivered + r.failed >= 3 ? `delivered ${Math.round(r.rate * 100)}% of ${r.delivered + r.failed} attempts in this window` : 'not tried on this task yet';
    out.push({ task: t.id, title: t.title, tried, to: next.name, why });
  }
  return out;
}

function score(r: EngineRecord | undefined): number {
  // Unranked engines sit in the middle: better than a proven weak one, worse than a proven strong one.
  if (!r || r.rate === null || r.delivered + r.failed < 3) return 0.5;
  return r.rate;
}
