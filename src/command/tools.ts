// The command center as MCP tools, so an agent can claim, heartbeat and report without a shell.
// Each tool runs the same command the CLI runs and returns its output. A non-zero exit is an error the agent can read.
import type { LocalTool } from '../tools.ts';
import { runCommand, type CommandContext } from './cli.ts';
import { BUILDS } from './builds.ts';

const PRIORITY = { type: 'number' as const, description: 'Priority: 1 high, 2 normal (default), 3 low' };
const OWNER = { type: 'string' as const, description: 'The agent that owns the job, e.g. "claude-7"' };
const ID = { type: 'string' as const, description: 'The job id, e.g. job-1a2b3c4d' };

async function capture(base: CommandContext, argv: string[]): Promise<string> {
  const lines: string[] = [];
  const code = await runCommand(argv, { ...base, out: (l) => lines.push(l), err: (l) => lines.push(l) });
  const text = lines.join('\n').trim();
  if (code !== 0) throw new Error(text || `exit ${code}`);
  return text || 'ok';
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? String(v) : undefined);
const flag = (name: string, v: unknown): string[] => {
  const n = num(v);
  return n === undefined ? [] : [`--${name}`, n];
};

export function commandTools(base: CommandContext): LocalTool[] {
  const call = (argv: (a: Record<string, unknown>) => string[]) => (a: Record<string, unknown>) => capture(base, argv(a));
  return [
    {
      name: 'command_status',
      description: 'Is the orchestrator alive, which jobs are running, stalled or waiting, and which builds fail. Call this first.',
      props: {},
      required: [],
      run: call(() => ['status']),
    },
    {
      name: 'queue_list',
      description: 'List jobs in the execution queue, most urgent first. Optional status filter: queued, running, done, failed or cancelled.',
      props: { status: { type: 'string', description: 'queued, running, done, failed or cancelled' } },
      required: [],
      run: call((a) => ['queue', 'list', ...(str(a.status) ? [str(a.status)] : [])]),
    },
    {
      name: 'queue_add',
      description: 'Add a job to the execution queue.',
      props: { title: { type: 'string', description: 'What the job is, in one sentence' }, priority: PRIORITY },
      required: ['title'],
      run: call((a) => ['queue', 'add', str(a.title), ...flag('priority', a.priority)]),
    },
    {
      name: 'queue_claim',
      description: 'Claim the most urgent queued job for an owner. Returns the job, or "no queued job". Renew it with queue_heartbeat while working.',
      props: { owner: OWNER },
      required: ['owner'],
      run: call((a) => ['queue', 'claim', str(a.owner)]),
    },
    {
      name: 'queue_heartbeat',
      description: 'Renew the lease on a job you claimed. Do this regularly, or the job is reclaimed as stalled.',
      props: { id: ID, owner: OWNER },
      required: ['id', 'owner'],
      run: call((a) => ['queue', 'heartbeat', str(a.id), str(a.owner)]),
    },
    {
      name: 'queue_done',
      description: 'Mark a job you claimed as done.',
      props: { id: ID, owner: OWNER },
      required: ['id', 'owner'],
      run: call((a) => ['queue', 'done', str(a.id), str(a.owner)]),
    },
    {
      name: 'queue_fail',
      description: 'Mark a job you claimed as failed, with the reason. It is requeued while it has attempts left.',
      props: { id: ID, owner: OWNER, reason: { type: 'string', description: 'Why it failed' } },
      required: ['id', 'owner', 'reason'],
      run: call((a) => ['queue', 'fail', str(a.id), str(a.owner), str(a.reason) || 'no reason given']),
    },
    {
      name: 'build_run',
      description: `Run one project check and record the result. Names: ${BUILDS.map((b) => b.name).join(', ')}. Fails when the check fails.`,
      props: { name: { type: 'string', description: BUILDS.map((b) => b.name).join(', ') } },
      required: ['name'],
      run: call((a) => ['build', str(a.name)]),
    },
    {
      name: 'command_insights',
      description: 'Recurring problems found from the queue and build history: repeated failures, stalled agents, slow builds, with what to change.',
      props: {},
      required: [],
      run: call(() => ['insights']),
    },
    {
      name: 'builds_recent',
      description: 'The latest build results, pass or fail.',
      props: { n: { type: 'number', description: 'How many results, 1 to 1000 (default 10)' } },
      required: [],
      run: call((a) => ['builds', ...(num(a.n) ? [num(a.n)!] : [])]),
    },
  ];
}
