// The command center's commands. `runCommand` takes its inputs and outputs as arguments so the tests drive it directly;
// src/command.ts is the thin entry point that passes the real folder, clock and console.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PROJECT_ROOT } from '../config.ts';
import { appendBuild, buildHealth, BUILDS, findBuild, readBuilds, runBuild, type BuildRecord, type BuildRunner } from './builds.ts';
import { DEFAULT_LEASE_MS, ExecutionQueue, JOB_STATUSES, QueueError, type JobStatus, type Priority } from './queue.ts';
import { orchestratorState, pidAlive, readBeat, writeBeat, type Beat } from './liveness.ts';
import { buildStatus, formatStatus } from './status.ts';
import { diagnose, formatChecks, type Facts } from './diagnose.ts';
import { findInsights, formatInsights } from './insights.ts';
import { selftest } from './selftest.ts';
import { which } from '../util.ts';

export interface CommandContext {
  /** Folder for queue.json, orchestrator.json and builds.jsonl. */
  dir: string;
  cwd: string;
  now: () => number;
  pid: number;
  isAlive: (pid: number) => boolean;
  /** Runs builds; tests replace it so they never start a real check. */
  runner?: BuildRunner;
  out: (line: string) => void;
  err: (line: string) => void;
}

export function defaultDir(env: NodeJS.ProcessEnv = process.env): string {
  return env.AUTOBOTS_COMMAND_DIR || join(env.AUTOBOTS_HOME || join(PROJECT_ROOT, 'data'), 'command');
}

export function defaultContext(env: NodeJS.ProcessEnv = process.env): CommandContext {
  return {
    dir: defaultDir(env),
    cwd: PROJECT_ROOT,
    now: Date.now,
    pid: process.pid,
    isAlive: pidAlive,
    out: (l) => console.log(l),
    err: (l) => console.error(l),
  };
}

const USAGE = `autobots command: the agent command center

  status [--check]               Orchestrator liveness, job counts, stalled and waiting work, failing builds
                                 (--check exits 1 when anything needs attention)
  beat [name]                    Record that the orchestrator is alive (call this from its loop)
  queue list [status]            Jobs, most urgent first; status: ${JOB_STATUSES.join(', ')}
  queue add <title> [--priority 1|2|3] [--max-attempts n] [--task <task-id>]
  queue claim <owner> [--lease-min n]   Take the most urgent queued job (prints nothing when there is none)
  queue heartbeat <id> <owner>   Renew a claimed job's lease
  queue done <id> <owner>
  queue fail <id> <owner> <reason>
  queue cancel <id>
  queue retry <id>               Requeue a failed or cancelled job with a fresh attempt budget
  queue reclaim                  Requeue jobs whose lease expired (stalled agents)
  build <${BUILDS.map((b) => b.name).join('|')}>   Run a check, record the result, exit 1 on failure
  builds [n]                     The latest n build results (default 10)
  diagnose                       Node, git, the folder, the queue, the lock and the runner; exit 1 if any fail
  selftest                       Exercise the queue, lock, beat and build history in a scratch folder; exit 1 if any fail
  insights                       Recurring failures, stalls and slow builds, with what to change
`;

interface Parsed {
  positional: string[];
  flags: Map<string, string | true>;
}

const VALUE_FLAGS = new Set(['priority', 'max-attempts', 'lease-min', 'timeout-min', 'task']);

function parse(args: string[]): Parsed {
  const positional: string[] = [];
  const flags = new Map<string, string | true>();
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a.startsWith('--')) {
      const name = a.slice(2);
      if (VALUE_FLAGS.has(name)) {
        const v = args[++i];
        if (v === undefined) throw new QueueError(`--${name} needs a value`);
        flags.set(name, v);
      } else {
        flags.set(name, true);
      }
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

function intFlag(p: Parsed, name: string, min: number, max: number): number | undefined {
  const v = p.flags.get(name);
  if (v === undefined) return undefined;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new QueueError(`--${name} must be a whole number from ${min} to ${max}`);
  return n;
}

export async function runCommand(argv: string[], ctx: CommandContext): Promise<number> {
  const [cmd = 'help', ...rest] = argv;
  try {
    const p = parse(rest);
    switch (cmd) {
      case 'help':
      case '--help':
        ctx.out(USAGE.trimEnd());
        return 0;
      case 'status':
        return status(p, ctx);
      case 'beat':
        return beat(p, ctx);
      case 'queue':
        return queue(p, ctx);
      case 'build':
        return await build(p, ctx);
      case 'builds':
        return builds(p, ctx);
      case 'diagnose':
        return diagnoseCmd(ctx);
      case 'selftest':
        return selftestCmd(ctx);
      case 'insights':
        return insightsCmd(ctx);
      default:
        ctx.err(`unknown command "${cmd}"\n\n${USAGE}`);
        return 2;
    }
  } catch (e) {
    ctx.err((e as Error).message);
    return 1;
  }
}

function paths(ctx: CommandContext) {
  return {
    queue: join(ctx.dir, 'queue.json'),
    beat: join(ctx.dir, 'orchestrator.json'),
    builds: join(ctx.dir, 'builds.jsonl'),
  };
}

function status(p: Parsed, ctx: CommandContext): number {
  const f = paths(ctx);
  const beat = readBeat(f.beat);
  const jobs = new ExecutionQueue(f.queue, ctx.now).list();
  const report = buildStatus({
    now: ctx.now(),
    jobs,
    beat,
    orchestrator: orchestratorState(beat, ctx.now(), ctx.isAlive),
    builds: buildHealth(readBuilds(f.builds)),
  });
  for (const line of formatStatus(report)) ctx.out(line);
  return p.flags.has('check') && !report.healthy ? 1 : 0;
}

function beat(p: Parsed, ctx: CommandContext): number {
  const name = p.positional[0] ?? 'orchestrator';
  const b: Beat = { pid: ctx.pid, name, at: ctx.now() };
  writeBeat(paths(ctx).beat, b);
  ctx.out(`beat recorded for ${name} (pid ${b.pid})`);
  return 0;
}

function queue(p: Parsed, ctx: CommandContext): number {
  const [sub, ...args] = p.positional;
  const q = new ExecutionQueue(paths(ctx).queue, ctx.now);
  const show = (j: { id: string; priority: Priority; status: JobStatus; title: string; owner: string | null; attempts: number; error: string | null }) =>
    ctx.out(`${j.id}  p${j.priority}  ${j.status.padEnd(9)}  ${j.attempts} tries  ${j.title}${j.owner ? `  [${j.owner}]` : ''}${j.error ? `  (${j.error})` : ''}`);
  switch (sub) {
    case 'list': {
      const status = args[0] as JobStatus | undefined;
      if (status && !JOB_STATUSES.includes(status)) throw new QueueError(`unknown status "${status}"`);
      const jobs = q.list(status);
      if (!jobs.length) ctx.out('no jobs');
      jobs.forEach(show);
      return 0;
    }
    case 'add': {
      const title = args.join(' ');
      const priority = intFlag(p, 'priority', 1, 3) as Priority | undefined;
      const task = p.flags.get('task');
      const job = q.add(title, { priority, maxAttempts: intFlag(p, 'max-attempts', 1, 20), taskId: typeof task === 'string' ? task : undefined });
      show(job);
      return 0;
    }
    case 'claim': {
      const [owner] = args;
      if (!owner) throw new QueueError('queue claim needs an owner name');
      const lease = intFlag(p, 'lease-min', 1, 24 * 60) ?? DEFAULT_LEASE_MS / 60_000;
      const job = q.claim(owner, lease * 60_000);
      if (job) show(job);
      else ctx.out('no queued job');
      return 0;
    }
    case 'heartbeat': {
      const [id, owner] = args;
      if (!id || !owner) throw new QueueError('queue heartbeat needs <id> <owner>');
      show(q.heartbeat(id, owner));
      return 0;
    }
    case 'done': {
      const [id, owner] = args;
      if (!id || !owner) throw new QueueError('queue done needs <id> <owner>');
      show(q.complete(id, owner));
      return 0;
    }
    case 'fail': {
      const [id, owner, ...reason] = args;
      if (!id || !owner) throw new QueueError('queue fail needs <id> <owner> <reason>');
      show(q.fail(id, owner, reason.join(' ')));
      return 0;
    }
    case 'cancel':
      show(q.cancel(requireId(args)));
      return 0;
    case 'retry':
      show(q.retry(requireId(args)));
      return 0;
    case 'reclaim': {
      const jobs = q.reclaimExpired();
      if (!jobs.length) ctx.out('no expired leases');
      jobs.forEach(show);
      return 0;
    }
    default:
      throw new QueueError(`unknown queue command "${sub ?? ''}". Run "npm run command -- help" for the list`);
  }
}

function requireId(args: string[]): string {
  if (!args[0]) throw new QueueError('this command needs a job id');
  return args[0];
}

async function build(p: Parsed, ctx: CommandContext): Promise<number> {
  const spec = findBuild(p.positional[0] ?? '');
  const timeoutMin = intFlag(p, 'timeout-min', 1, 240);
  ctx.out(`running ${spec.name}: ${spec.command} ${spec.args.join(' ')}`);
  const record: BuildRecord = await runBuild(spec, { cwd: ctx.cwd, now: ctx.now, runner: ctx.runner, timeoutMs: timeoutMin ? timeoutMin * 60_000 : undefined });
  appendBuild(paths(ctx).builds, record);
  const seconds = (record.durationMs / 1000).toFixed(1);
  if (record.ok) {
    ctx.out(`${spec.name} passed in ${seconds}s`);
    return 0;
  }
  ctx.out(record.tail.trimEnd());
  ctx.err(`${spec.name} failed in ${seconds}s${record.timedOut ? ' (timed out)' : ` (exit ${record.code})`}`);
  return 1;
}

function builds(p: Parsed, ctx: CommandContext): number {
  const raw = p.positional[0];
  const n = raw === undefined ? 10 : Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 1000) throw new QueueError('builds takes a whole number of results to show, from 1 to 1000');
  const all = readBuilds(paths(ctx).builds);
  if (!all.length) ctx.out('no builds recorded yet');
  for (const r of all.slice(-n)) {
    const when = new Date(r.at).toISOString().replace('T', ' ').slice(0, 16);
    ctx.out(`${when}  ${r.ok ? 'pass' : 'FAIL'}  ${r.name.padEnd(9)}  ${(r.durationMs / 1000).toFixed(1)}s${r.timedOut ? '  timed out' : ''}`);
  }
  return 0;
}

function diagnoseCmd(ctx: CommandContext): number {
  const f = paths(ctx);
  let folderWritable = true;
  try {
    mkdirSync(ctx.dir, { recursive: true });
    const probe = join(ctx.dir, '.write-probe');
    writeFileSync(probe, 'ok');
    rmSync(probe, { force: true });
  } catch {
    folderWritable = false;
  }
  let queueError: string | null = null;
  try {
    new ExecutionQueue(f.queue, ctx.now);
  } catch (e) {
    queueError = (e as Error).message;
  }
  const beat = readBeat(f.beat);
  const facts: Facts = {
    nodeVersion: process.version,
    gitFound: Boolean(which('git')),
    folderWritable,
    queueError,
    queueFile: f.queue,
    lockHeld: existsSync(`${f.queue}.lock`),
    orchestrator: orchestratorState(beat, ctx.now(), ctx.isAlive),
  };
  const checks = diagnose(facts);
  for (const line of formatChecks(checks)) ctx.out(line);
  return checks.every((c) => c.ok) ? 0 : 1;
}

function selftestCmd(ctx: CommandContext): number {
  const scratch = mkdtempSync(join(tmpdir(), 'autobots-selftest-'));
  const checks = selftest(scratch);
  for (const c of checks) ctx.out(`${c.ok ? 'ok  ' : 'FAIL'}  ${c.name}${c.ok ? '' : `: ${c.detail}`}`);
  const failed = checks.filter((c) => !c.ok).length;
  ctx.out(failed ? `Verdict: ${failed} of ${checks.length} failed` : `Verdict: all ${checks.length} pass`);
  return failed ? 1 : 0;
}

function insightsCmd(ctx: CommandContext): number {
  const f = paths(ctx);
  const jobs = new ExecutionQueue(f.queue, ctx.now).list();
  for (const line of formatInsights(findInsights({ jobs, builds: readBuilds(f.builds) }))) ctx.out(line);
  return 0;
}
