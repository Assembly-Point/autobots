import { formatInsights, formatQueue, formatStatus, findingsOf, type Snapshot } from './commandcenter.ts';
import { recurring, recurringFindings, type FindingEvent } from './findinglog.ts';
import { insights, type Proposal } from './insights.ts';
import { describeWhy, type CliState } from './report.ts';
import type { LocalTool } from './tools.ts';
import type { Finding } from './watchdog.ts';

/**
 * The command center as MCP tools (`autobots ops-mcp`), so an agent such as Claude Code can watch and steer a running
 * autobots: the same views as `autobots status`, `queue`, `insights` and `why`, plus the few actions that are safe to
 * hand to an agent (queue, retry, escalate). Nothing here deletes, merges or deploys.
 */

export interface OpsEnv {
  snapshot(): Promise<Snapshot>;
  /** POST to the running server's API; throws with the server's message on failure. */
  post(path: string, body: unknown): Promise<unknown>;
  /** The watchdog's history (data/findings.jsonl), when this computer can read it. */
  findingEvents?(): FindingEvent[];
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v));

/** Picks the engine to escalate to when none is named: the first suggestion for that task. */
export async function escalate(env: OpsEnv, id: string, engine?: string): Promise<string> {
  const s = await env.snapshot();
  if (s.source !== 'live') throw new Error('autobots is not running, so nothing can be retried. Start it with: npm run up');
  const matches = s.tasks.filter((t) => t.id === id || t.id.startsWith(id));
  if (matches.length !== 1) throw new Error(matches.length ? `"${id}" matches ${matches.length} tasks: give more characters` : `no task matches "${id}"`);
  const t = matches[0]!;
  let to = engine;
  if (!to) {
    const ready = s.engines.filter((e) => e.ready && e.inOrder).map((e) => e.name);
    const x = insights(s.tasks, s.now, { ready }).escalations.find((e) => e.task === t.id);
    if (!x) throw new Error(`no other ready engine to try for ${t.id} (tried: ${[...new Set(t.attempts.map((a) => a.engine))].join(', ') || 'none'})`);
    to = x.to;
  }
  await env.post(`/api/tasks/${encodeURIComponent(t.id)}/apply`, { type: 'retry_with_engine', value: to });
  return `${t.id} queued again with ${to}.`;
}

/** Puts each proposal in the inbox (never the queue: you approve it). A proposal made before is skipped by its key. */
export async function propose(env: Pick<OpsEnv, 'post'>, ps: readonly Proposal[]): Promise<string[]> {
  if (!ps.length) return ['Nothing to propose: no failure came back across three tasks.'];
  const out: string[] = [];
  for (const p of ps) {
    try {
      const r = (await env.post('/api/tasks', { repo: p.repo, prompt: p.prompt, inbox: true, key: p.key })) as { id?: string };
      out.push(r.id ? `proposed ${r.id} in ${p.repo} (inbox): approve with autobots approve ${r.id}` : `already proposed before in ${p.repo}: ${p.key}`);
    } catch (e) {
      out.push(`could not propose in ${p.repo}: ${(e as Error).message}`);
    }
  }
  return out;
}

/** Adds the problems that keep coming back, from the watchdog's history, to the insights. */
export function withHistory<X extends { days: number; findings: Finding[] }>(x: X, env: Pick<OpsEnv, 'findingEvents'>, now: number): X {
  const events = env.findingEvents?.() ?? [];
  return { ...x, findings: [...recurringFindings(recurring(events, now, x.days), x.days), ...x.findings] };
}

export function opsTools(env: OpsEnv): LocalTool[] {
  return [
    {
      name: 'autobots_status',
      description: 'Is autobots alive, what is running, and every problem right now: stalled agents, a stuck scheduler, failing CI, failed deploys, blocked or long-waiting tasks, engines that are out. Each problem has the command that fixes it.',
      props: {},
      required: [],
      run: async () => {
        const s = await env.snapshot();
        return formatStatus(s, findingsOf(s)).join('\n');
      },
    },
    {
      name: 'autobots_queue',
      description: 'The persistent execution queue in the order the scheduler will take it, with why each task waits, plus blocked tasks that retry by themselves.',
      props: {},
      required: [],
      run: async () => formatQueue(await env.snapshot()).join('\n'),
    },
    {
      name: 'autobots_insights',
      description: 'Recurring inefficiencies from the attempt history: delivery rate per engine, checks or errors that keep failing across tasks, tasks that churn, the slowest stages, and which engine to escalate each blocked task to.',
      props: { days: { type: 'number', description: 'How many days back to look (default 14).' } },
      required: [],
      run: async (a) => {
        const s = await env.snapshot();
        const days = Number(a.days) > 0 ? Number(a.days) : 14;
        const ready = s.engines.length ? s.engines.filter((e) => e.ready && e.inOrder).map((e) => e.name) : undefined;
        return formatInsights(withHistory(insights(s.tasks, s.now, { days, ...(ready ? { ready } : {}) }), env, s.now)).join('\n');
      },
    },
    {
      name: 'autobots_propose_fixes',
      description: 'For each failure that stopped attempts across three or more tasks, put one task that fixes its root cause in the inbox (for human approval). Each problem is proposed only once.',
      props: { days: { type: 'number', description: 'How many days back to look (default 14).' } },
      required: [],
      run: async (a) => {
        const s = await env.snapshot();
        const days = Number(a.days) > 0 ? Number(a.days) : 14;
        return (await propose(env, insights(s.tasks, s.now, { days }).proposals)).join('\n');
      },
    },
    {
      name: 'autobots_task',
      description: 'One task: its status and every attempt with its engine, outcome, reason, failing check and the end of its output.',
      props: { id: { type: 'string', description: 'Task id, or the start of one.' } },
      required: ['id'],
      run: async (a) => describeWhy({ tasks: (await env.snapshot()).tasks } as unknown as CliState, str(a.id)).join('\n'),
    },
    {
      name: 'autobots_add_task',
      description: 'Queue a new task for a project. Use for a concrete, verifiable change; autobots runs it in an isolated worktree and delivers it the way the project is set to.',
      props: { repo: { type: 'string', description: 'Project name, as autobots_status or the dashboard lists it.' }, prompt: { type: 'string', description: 'What to change, specific enough to verify.' } },
      required: ['repo', 'prompt'],
      run: async (a) => {
        const r = (await env.post('/api/tasks', { repo: str(a.repo), prompt: str(a.prompt) })) as { id?: string };
        return `queued ${r.id ?? '(no id returned)'}`;
      },
    },
    {
      name: 'autobots_retry',
      description: 'Queue a blocked or cancelled task again with the same engine order.',
      props: { id: { type: 'string', description: 'Task id.' } },
      required: ['id'],
      run: async (a) => {
        await env.post(`/api/tasks/${encodeURIComponent(str(a.id))}/retry`, {});
        return `queued ${str(a.id)} again`;
      },
    },
    {
      name: 'autobots_escalate',
      description: 'Retry a blocked task with another engine. Without an engine, picks the ready engine with the best delivery record that this task has not tried yet.',
      props: { id: { type: 'string', description: 'Task id.' }, engine: { type: 'string', description: 'Engine name (optional).' } },
      required: ['id'],
      run: (a) => escalate(env, str(a.id), str(a.engine) || undefined),
    },
  ];
}
