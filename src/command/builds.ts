// Runs the project's checks as named builds and keeps a history, so a failing build is visible without rerunning it.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { run, type RunResult } from '../util.ts';

export interface BuildSpec {
  name: string;
  command: string;
  args: string[];
}

export const BUILDS: readonly BuildSpec[] = [
  { name: 'typecheck', command: 'npm', args: ['run', 'typecheck'] },
  { name: 'lint', command: 'npm', args: ['run', 'lint'] },
  { name: 'test', command: 'npm', args: ['test'] },
];

export interface BuildRecord {
  name: string;
  at: number;
  durationMs: number;
  ok: boolean;
  code: number | null;
  timedOut: boolean;
  /** The last lines of output, enough to see why it failed. */
  tail: string;
}

export const TAIL_CHARS = 1500;
export const BUILD_TIMEOUT_MS = 15 * 60_000;

export type BuildRunner = (cmd: string, args: string[], o: { cwd: string; timeoutMs: number }) => Promise<RunResult>;

export async function runBuild(
  spec: BuildSpec,
  o: { cwd: string; timeoutMs?: number; now?: () => number; runner?: BuildRunner },
): Promise<BuildRecord> {
  const now = o.now ?? Date.now;
  const runner = o.runner ?? ((cmd, args, opts) => run(cmd, args, opts));
  const started = now();
  const r = await runner(spec.command, spec.args, { cwd: o.cwd, timeoutMs: o.timeoutMs ?? BUILD_TIMEOUT_MS });
  const ok = r.code === 0 && !r.timedOut && !r.aborted;
  return {
    name: spec.name,
    at: started,
    durationMs: now() - started,
    ok,
    code: r.code,
    timedOut: r.timedOut,
    tail: (r.out ?? '').slice(-TAIL_CHARS),
  };
}

export function findBuild(name: string): BuildSpec {
  const spec = BUILDS.find((b) => b.name === name);
  if (!spec) throw new Error(`unknown build "${name}" (known: ${BUILDS.map((b) => b.name).join(', ')})`);
  return spec;
}

export function appendBuild(file: string, record: BuildRecord) {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(record)}\n`);
}

/** One line per record. Damaged lines are skipped, so one bad write never hides the rest of the history. */
export function readBuilds(file: string): BuildRecord[] {
  if (!existsSync(file)) return [];
  const out: BuildRecord[] = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      const r = JSON.parse(line) as BuildRecord;
      if (typeof r.name === 'string' && typeof r.at === 'number' && typeof r.ok === 'boolean') out.push(r);
    } catch {
      // skip
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

export interface BuildHealth {
  name: string;
  lastAt: number;
  lastOk: boolean;
  /** Builds in a row that failed, counting back from the newest run. 0 when the newest run passed. */
  failingRuns: number;
}

/** The newest result of every build name, and how many runs in a row have failed. */
export function buildHealth(records: BuildRecord[]): BuildHealth[] {
  const byName = new Map<string, BuildRecord[]>();
  for (const r of records) byName.set(r.name, [...(byName.get(r.name) ?? []), r]);
  return [...byName.entries()]
    .map(([name, runs]) => {
      const last = runs[runs.length - 1]!;
      let failingRuns = 0;
      for (let i = runs.length - 1; i >= 0 && !runs[i]!.ok; i--) failingRuns++;
      return { name, lastAt: last.at, lastOk: last.ok, failingRuns };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
