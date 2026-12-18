import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { buildStatus, formatStatus } from '../src/command/status.ts';
import { buildHealth, type BuildRecord } from '../src/command/builds.ts';
import { orchestratorState, readBeat, stalledJobs, waitingTooLong, writeBeat, BEAT_STALE_MS, WAIT_LIMIT_MS } from '../src/command/liveness.ts';
import type { Job } from '../src/command/queue.ts';

const NOW = Date.UTC(2026, 11, 18, 12);
const job = (o: Partial<Job>): Job => ({
  id: 'job-1', title: 'a job', priority: 2, status: 'queued', attempts: 0, maxAttempts: 3,
  createdAt: NOW, updatedAt: NOW, owner: null, leaseUntil: null, error: null, taskId: null, ...o,
});
const build = (o: Partial<BuildRecord>): BuildRecord => ({ name: 'test', at: NOW, durationMs: 1, ok: true, code: 0, timedOut: false, tail: '', ...o });

describe('orchestrator liveness', () => {
  test('no heartbeat means missing', () => {
    assert.equal(orchestratorState(null, NOW), 'missing');
  });
  test('a fresh beat is alive, whatever the process check says', () => {
    assert.equal(orchestratorState({ pid: 1, name: 'o', at: NOW - BEAT_STALE_MS }, NOW, () => false), 'alive');
  });
  test('an old beat with a live process is stale, with no process it is dead', () => {
    const beat = { pid: 7, name: 'o', at: NOW - BEAT_STALE_MS - 1 };
    assert.equal(orchestratorState(beat, NOW, () => true), 'stale');
    assert.equal(orchestratorState(beat, NOW, () => false), 'dead');
  });
  test('the beat file round-trips, and a damaged one reads as no beat', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cmd-beat-'));
    try {
      const file = join(dir, 'orchestrator.json');
      writeBeat(file, { pid: 42, name: 'runner', at: NOW });
      assert.deepEqual(readBeat(file), { pid: 42, name: 'runner', at: NOW });
      assert.equal(readBeat(join(dir, 'absent.json')), null);
      writeFileSync(file, '{"pid":"x"');
      assert.equal(readBeat(file), null);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('stalled and waiting work', () => {
  test('a running job whose lease has passed is stalled; a renewed one is not', () => {
    const jobs = [
      job({ id: 'stuck', status: 'running', owner: 'a', leaseUntil: NOW - 1 }),
      job({ id: 'fine', status: 'running', owner: 'b', leaseUntil: NOW + 1 }),
      job({ id: 'queued', status: 'queued' }),
    ];
    assert.deepEqual(stalledJobs(jobs, NOW).map((j) => j.id), ['stuck']);
  });

  test('a queued job waiting past the limit is reported, a newer one is not', () => {
    const jobs = [
      job({ id: 'old', createdAt: NOW - WAIT_LIMIT_MS - 1 }),
      job({ id: 'new', createdAt: NOW - WAIT_LIMIT_MS + 1 }),
      job({ id: 'old-running', status: 'running', createdAt: NOW - WAIT_LIMIT_MS * 2 }),
    ];
    assert.deepEqual(waitingTooLong(jobs, NOW).map((j) => j.id), ['old']);
  });
});

describe('build history', () => {
  test('health is the newest result per build, with the count of failures in a row', () => {
    const records = [
      build({ name: 'test', at: 1, ok: false }),
      build({ name: 'test', at: 2, ok: false }),
      build({ name: 'test', at: 3, ok: true }),
      build({ name: 'lint', at: 4, ok: false }),
      build({ name: 'lint', at: 5, ok: false }),
    ];
    assert.deepEqual(buildHealth(records), [
      { name: 'lint', lastAt: 5, lastOk: false, failingRuns: 2 },
      { name: 'test', lastAt: 3, lastOk: true, failingRuns: 0 },
    ]);
  });
});

describe('status report', () => {
  test('an empty system with no beat says so and needs attention', () => {
    const r = buildStatus({ now: NOW, jobs: [], beat: null, orchestrator: 'missing', builds: [] });
    assert.equal(r.healthy, false);
    assert.equal(formatStatus(r).at(-1), 'Verdict: needs attention');
    assert.match(formatStatus(r)[0]!, /never seen/);
  });

  test('a live orchestrator with no problems is healthy and shows its counts', () => {
    const jobs = [job({ status: 'running', owner: 'a', leaseUntil: NOW + 1 }), job({ id: 'b' })];
    const r = buildStatus({
      now: NOW,
      jobs,
      beat: { pid: 1, name: 'runner', at: NOW - 5_000 },
      orchestrator: 'alive',
      builds: buildHealth([build({ name: 'test' })]),
    });
    assert.equal(r.healthy, true);
    const lines = formatStatus(r);
    assert.equal(lines[0], 'Orchestrator: alive (last beat 5s ago, runner)');
    assert.equal(lines[1], 'Jobs: 1 queued, 1 running, 0 done, 0 failed, 0 cancelled');
    assert.equal(lines.at(-1), 'Verdict: healthy');
  });

  test('a stalled agent and a failing build both make it unhealthy and are named', () => {
    const r = buildStatus({
      now: NOW,
      jobs: [job({ id: 'stuck', title: 'refactor', status: 'running', owner: 'agent-2', leaseUntil: NOW - 1 })],
      beat: { pid: 1, name: 'runner', at: NOW },
      orchestrator: 'alive',
      builds: buildHealth([build({ name: 'typecheck', ok: false })]),
    });
    assert.equal(r.healthy, false);
    const text = formatStatus(r).join('\n');
    assert.match(text, /Stalled: 1\n {2}stuck refactor \(owner agent-2\)/);
    assert.match(text, /Failing builds: typecheck \(1 in a row\)/);
  });
});
