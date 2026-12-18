import type { Task } from '../src/types.ts';

// Shared by the command center tests (watchdog, insights, commandcenter).
export const MIN = 60_000;
export const NOW = Date.parse('2026-12-18T12:00:00Z');

export function task(p: Partial<Task> & { id: string }): Task {
  return { key: p.id, repo: 'app', title: `task ${p.id}`, prompt: 'do it', priority: 2, source: 'manual', status: 'queued', attempts: [], created: NOW - 10 * MIN, updated: NOW - MIN, blockedCount: 0, ...p };
}
