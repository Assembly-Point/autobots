// Hands jobs from the command queue to the runner. Off unless AUTOBOTS_QUEUE_RUNNER=1: a job then starts a task that
// already exists in autobots (by its id), and nothing else runs from the queue. The runner stays the only owner of
// task state; this module only asks it to queue a task that is still in the inbox.
import type { ExecutionQueue, Job } from './command/queue.ts';

export const QUEUE_RUNNER_ENV = 'AUTOBOTS_QUEUE_RUNNER';
export const QUEUE_OWNER = 'runner';

export function queueRunnerOn(env: NodeJS.ProcessEnv = process.env): boolean {
  return env[QUEUE_RUNNER_ENV] === '1';
}

export interface IntakeTask {
  id: string;
  status: string;
}

export interface IntakeResult {
  job: Job;
  outcome: 'queued' | 'already' | 'failed';
  note: string;
}

/**
 * Claims the most urgent queued job and acts on it. Returns null when the queue has nothing to take.
 * A job without a task id, or whose task is missing, cancelled or blocked, is cancelled with the reason in the log.
 */
export function takeNextJob(
  q: ExecutionQueue,
  find: (id: string) => IntakeTask | undefined,
  queueTask: (id: string) => void,
): IntakeResult | null {
  const job = q.claim(QUEUE_OWNER);
  if (!job) return null;
  // These problems will not clear by trying again, so the job is cancelled rather than requeued; the note goes to the runner log.
  const fail = (note: string): IntakeResult => ({ job: q.cancel(job.id), outcome: 'failed', note });
  if (!job.taskId) return fail('job has no task id (queue add --task <id>)');
  const task = find(job.taskId);
  if (!task) return fail(`no task with id ${job.taskId}`);
  if (task.status === 'cancelled' || task.status === 'blocked') return fail(`task ${task.id} is ${task.status}; retry it in autobots`);
  if (task.status === 'inbox') {
    queueTask(task.id);
    return { job: q.complete(job.id, QUEUE_OWNER), outcome: 'queued', note: `queued task ${task.id}` };
  }
  return { job: q.complete(job.id, QUEUE_OWNER), outcome: 'already', note: `task ${task.id} is already ${task.status}` };
}
