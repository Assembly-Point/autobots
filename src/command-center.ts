import type { Status, Task } from './types.ts';

// Phase 1 of the command center: is the orchestrator alive, and which running tasks have gone quiet.
// Pure functions, so the CLI only fetches data and prints what these return.

/** A running task with no change to its record for this long is reported as stalled (flagged, never cancelled). */
export const STALL_MS = 30 * 60_000;
/** The runner ticks every few seconds; a last tick older than this means the loop is not turning. */
export const TICK_STALE_MS = 2 * 60_000;

export type Liveness = 'alive' | 'stale' | 'down';

export interface LivenessInput {
  /** Whether the server answered at all. */
  reachable: boolean;
  /** When the runner last finished a tick (ms since epoch), from the summary. */
  tickAt?: number;
  /** When the server started, used until the first tick has happened. */
  startedAt?: number;
  now: number;
  staleMs?: number;
}

/** Alive when the runner ticked recently; stale when it has not; down when nothing answers. */
export function orchestratorLiveness(i: LivenessInput): { state: Liveness; sinceTickMs?: number } {
  if (!i.reachable) return { state: 'down' };
  const last = i.tickAt || i.startedAt || i.now;
  const sinceTickMs = Math.max(0, i.now - last);
  return { state: sinceTickMs > (i.staleMs ?? TICK_STALE_MS) ? 'stale' : 'alive', sinceTickMs };
}

export interface Stall {
  id: string;
  repo: string;
  title: string;
  phase?: string;
  idleMs: number;
}

/** Running tasks whose record has not changed for longer than `thresholdMs`, longest idle first. */
export function stalledTasks(tasks: readonly Task[], now: number, thresholdMs: number = STALL_MS): Stall[] {
  return tasks
    .filter((t) => t.status === 'running' && now - t.updated > thresholdMs)
    .map((t) => ({ id: t.id, repo: t.repo, title: t.title, phase: t.phase, idleMs: now - t.updated }))
    .sort((a, b) => b.idleMs - a.idleMs);
}

const COUNTED: Status[] = ['running', 'queued', 'inbox', 'blocked'];

export function queueCounts(tasks: readonly Task[]): Record<Status, number> {
  const out = { inbox: 0, queued: 0, running: 0, delivered: 0, blocked: 0, cancelled: 0 } satisfies Record<Status, number>;
  for (const t of tasks) out[t.status]++;
  return out;
}

const minutes = (ms: number) => `${Math.max(1, Math.round(ms / 60_000))} min`;

/** The text `autobots status` prints. */
export function describeStatus(i: {
  liveness: { state: Liveness; sinceTickMs?: number };
  port: number;
  tasks: readonly Task[];
  now: number;
  stallMs?: number;
}): string[] {
  const { liveness } = i;
  const lines: string[] = [];
  if (liveness.state === 'down') {
    // Nothing answered, so the queue is unknown: say so instead of printing zeros.
    return [`Orchestrator: down (nothing answers on port ${i.port}). Start it with: npm run up`];
  } else if (liveness.state === 'stale') {
    lines.push(`Orchestrator: stale (last tick ${minutes(liveness.sinceTickMs ?? 0)} ago). The server answers but the runner loop may be stuck.`);
  } else {
    lines.push(`Orchestrator: alive (last tick ${Math.round((liveness.sinceTickMs ?? 0) / 1000)} s ago)`);
  }
  const c = queueCounts(i.tasks);
  lines.push(`Queue: ${COUNTED.map((s) => `${c[s]} ${s}`).join(', ')}`);
  const stalls = stalledTasks(i.tasks, i.now, i.stallMs ?? STALL_MS);
  if (!stalls.length) lines.push('Stalled: none');
  else {
    lines.push(`Stalled: ${stalls.length}`);
    for (const s of stalls) lines.push(`  ${s.id}  ${s.repo}  idle ${minutes(s.idleMs)}${s.phase ? `  [${s.phase}]` : ''}  ${s.title}`);
  }
  return lines;
}
