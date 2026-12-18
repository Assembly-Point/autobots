// Recurring problems, found from the queue and the build history. Each finding names the evidence and what to change,
// so the command center can suggest improvements to its own tools and to the way work is run.
import type { BuildRecord } from './builds.ts';
import type { Job } from './queue.ts';

export interface Finding {
  kind: 'failing-build' | 'repeated-error' | 'repeated-stall' | 'slow-build';
  subject: string;
  count: number;
  detail: string;
  suggestion: string;
}

export const MIN_REPEATS = 2;
export const SLOW_FACTOR = 2;
export const MIN_HISTORY = 3;

/** Same failure, different ids, numbers and paths: one group. */
export function normalizeError(text: string): string {
  return text
    .toLowerCase()
    .replace(/job-[0-9a-f]+/g, 'job')
    .replace(/(?:[a-z]:)?[\\/][\w.\-\\/]+/g, 'path')
    .replace(/\d+/g, '#')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findInsights(input: { jobs: Job[]; builds: BuildRecord[] }): Finding[] {
  const out: Finding[] = [];
  const byName = new Map<string, BuildRecord[]>();
  for (const b of input.builds) byName.set(b.name, [...(byName.get(b.name) ?? []), b]);

  for (const [name, runs] of [...byName.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    let failing = 0;
    for (let i = runs.length - 1; i >= 0 && !runs[i]!.ok; i--) failing++;
    if (failing >= MIN_REPEATS) {
      out.push({
        kind: 'failing-build',
        subject: name,
        count: failing,
        detail: `${name} failed ${failing} runs in a row`,
        suggestion: `Run "npm run command -- build ${name}" locally, fix the root cause, and do not queue more work on top until it passes.`,
      });
    }
    const last = runs[runs.length - 1]!;
    const before = runs.slice(0, -1).filter((r) => r.ok).map((r) => r.durationMs).sort((a, b) => a - b);
    if (runs.length > MIN_HISTORY && before.length && last.ok) {
      const median = before[Math.floor(before.length / 2)]!;
      if (median > 0 && last.durationMs > median * SLOW_FACTOR) {
        out.push({
          kind: 'slow-build',
          subject: name,
          count: 1,
          detail: `${name} took ${(last.durationMs / 1000).toFixed(1)}s, against a median of ${(median / 1000).toFixed(1)}s`,
          suggestion: `Look at what ${name} now runs; split slow tests from fast ones or cache the step.`,
        });
      }
    }
  }

  const stalls = input.jobs.filter((j) => j.error?.startsWith('lease expired'));
  if (stalls.length >= MIN_REPEATS) {
    out.push({
      kind: 'repeated-stall',
      subject: 'agents',
      count: stalls.length,
      detail: `${stalls.length} jobs were reclaimed after their agent stopped renewing the lease`,
      suggestion: 'Renew leases more often while working, or split long jobs into smaller ones, so an agent that stops is noticed in minutes.',
    });
  }

  const groups = new Map<string, { count: number; sample: string }>();
  for (const j of input.jobs) {
    if (!j.error || j.error.startsWith('lease expired')) continue;
    const key = normalizeError(j.error);
    const g = groups.get(key) ?? { count: 0, sample: j.error };
    g.count++;
    groups.set(key, g);
  }
  for (const [key, g] of groups) {
    if (g.count >= MIN_REPEATS) {
      out.push({
        kind: 'repeated-error',
        subject: key,
        count: g.count,
        detail: `${g.count} jobs failed with: ${g.sample}`,
        suggestion: 'The same failure keeps coming back: fix its cause once, or add a check that catches it before a job is marked done.',
      });
    }
  }
  return out;
}

export function formatInsights(findings: Finding[]): string[] {
  if (!findings.length) return ['No recurring problems found.'];
  return findings.flatMap((f) => [`[${f.kind}] ${f.detail}`, `  next: ${f.suggestion}`]);
}
