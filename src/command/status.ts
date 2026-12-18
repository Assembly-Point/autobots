// One report that answers: is the orchestrator alive, what is running, what has stalled, what is waiting, and what failed.
import type { BuildHealth } from './builds.ts';
import { stalledJobs, waitingTooLong, type Beat, type OrchestratorState } from './liveness.ts';
import type { Job, JobStatus } from './queue.ts';
import { JOB_STATUSES } from './queue.ts';

export interface StatusInput {
  now: number;
  jobs: Job[];
  beat: Beat | null;
  orchestrator: OrchestratorState;
  builds: BuildHealth[];
}

export interface StatusReport {
  orchestrator: { state: OrchestratorState; name: string | null; ageSeconds: number | null };
  counts: Record<JobStatus, number>;
  stalled: Job[];
  waiting: Job[];
  failedBuilds: BuildHealth[];
  healthy: boolean;
}

export function buildStatus(input: StatusInput): StatusReport {
  const counts = Object.fromEntries(JOB_STATUSES.map((s) => [s, 0])) as Record<JobStatus, number>;
  for (const j of input.jobs) counts[j.status]++;
  const stalled = stalledJobs(input.jobs, input.now);
  const waiting = waitingTooLong(input.jobs, input.now);
  const failedBuilds = input.builds.filter((b) => !b.lastOk);
  const orchestratorOk = input.orchestrator === 'alive';
  return {
    orchestrator: {
      state: input.orchestrator,
      name: input.beat?.name ?? null,
      ageSeconds: input.beat ? Math.max(0, Math.round((input.now - input.beat.at) / 1000)) : null,
    },
    counts,
    stalled,
    waiting,
    failedBuilds,
    healthy: orchestratorOk && stalled.length === 0 && failedBuilds.length === 0,
  };
}

const ORCHESTRATOR_TEXT: Record<OrchestratorState, string> = {
  alive: 'alive',
  stale: 'stale: its heartbeat is old but the process still exists (probably hung)',
  dead: 'dead: its heartbeat is old and the process has gone',
  missing: 'never seen: no heartbeat file',
};

export function formatStatus(r: StatusReport): string[] {
  const lines: string[] = [];
  const age = r.orchestrator.ageSeconds === null ? '' : ` (last beat ${r.orchestrator.ageSeconds}s ago${r.orchestrator.name ? `, ${r.orchestrator.name}` : ''})`;
  lines.push(`Orchestrator: ${ORCHESTRATOR_TEXT[r.orchestrator.state]}${age}`);
  lines.push(`Jobs: ${JOB_STATUSES.map((s) => `${r.counts[s]} ${s}`).join(', ')}`);
  lines.push(r.stalled.length ? `Stalled: ${r.stalled.length}` : 'Stalled: none');
  for (const j of r.stalled) lines.push(`  ${j.id} ${j.title} (owner ${j.owner ?? 'unknown'})`);
  lines.push(r.waiting.length ? `Waiting over an hour: ${r.waiting.length}` : 'Waiting over an hour: none');
  for (const j of r.waiting) lines.push(`  ${j.id} ${j.title}`);
  lines.push(r.failedBuilds.length ? `Failing builds: ${r.failedBuilds.map((b) => `${b.name} (${b.failingRuns} in a row)`).join(', ')}` : 'Failing builds: none');
  lines.push(r.healthy ? 'Verdict: healthy' : 'Verdict: needs attention');
  return lines;
}
