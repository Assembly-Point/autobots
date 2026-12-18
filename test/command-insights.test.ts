import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import type { BuildRecord } from '../src/command/builds.ts';
import { diagnose, nodeAtLeast, type Facts } from '../src/command/diagnose.ts';
import { findInsights, normalizeError } from '../src/command/insights.ts';
import { selftest } from '../src/command/selftest.ts';
import type { Job } from '../src/command/queue.ts';

const build = (o: Partial<BuildRecord>): BuildRecord => ({ name: 'test', at: 0, durationMs: 1_000, ok: true, code: 0, timedOut: false, tail: '', ...o });
const job = (o: Partial<Job>): Job => ({ id: 'job-1', title: 't', priority: 2, status: 'failed', attempts: 1, maxAttempts: 1, createdAt: 0, updatedAt: 0, owner: null, leaseUntil: null, error: null, taskId: null, ...o });

describe('insights', () => {
  test('a build failing twice in a row is a finding, once it passes it is not', () => {
    const failing = findInsights({ jobs: [], builds: [build({ at: 1, ok: true }), build({ at: 2, ok: false }), build({ at: 3, ok: false })] });
    assert.deepEqual(failing.map((f) => [f.kind, f.subject, f.count]), [['failing-build', 'test', 2]]);
    assert.deepEqual(findInsights({ jobs: [], builds: [build({ at: 2, ok: false }), build({ at: 3, ok: true })] }), []);
  });

  test('one failure is not a pattern', () => {
    assert.deepEqual(findInsights({ jobs: [job({ error: 'boom' })], builds: [build({ ok: false })] }), []);
  });

  test('the same error with different ids and numbers is one repeated error', () => {
    const jobs = [
      job({ id: 'job-aa', error: 'tests red: 3 failed in /home/ci/work/a.ts' }),
      job({ id: 'job-bb', error: 'tests red: 7 failed in /tmp/x/b.ts' }),
    ];
    const f = findInsights({ jobs, builds: [] });
    assert.equal(f.length, 1);
    assert.equal(f[0]!.kind, 'repeated-error');
    assert.equal(f[0]!.count, 2);
    assert.equal(normalizeError('job-ff1 failed 12 times'), 'job failed # times');
  });

  test('two reclaimed leases are a repeated stall, with a suggestion to renew more often', () => {
    const jobs = [job({ error: 'lease expired (owner a stopped renewing it)' }), job({ id: 'job-2', error: 'lease expired (owner b stopped renewing it)' })];
    const f = findInsights({ jobs, builds: [] });
    assert.deepEqual(f.map((x) => x.kind), ['repeated-stall']);
    assert.match(f[0]!.suggestion, /[Rr]enew/);
  });

  test('a passing build that takes twice its usual time is a slow-build finding', () => {
    const builds = [build({ at: 1, durationMs: 1_000 }), build({ at: 2, durationMs: 1_100 }), build({ at: 3, durationMs: 900 }), build({ at: 4, durationMs: 5_000 })];
    assert.deepEqual(findInsights({ jobs: [], builds }).map((f) => f.kind), ['slow-build']);
  });
});

describe('diagnose', () => {
  test('node versions are compared as numbers, so 22.9 is older than 22.18', () => {
    assert.equal(nodeAtLeast('v22.18.0'), true);
    assert.equal(nodeAtLeast('v22.9.0'), false);
    assert.equal(nodeAtLeast('v23.0.0'), true);
    assert.equal(nodeAtLeast('v20.11.1'), false);
  });

  test('every check reports, and a held lock or a missing runner is named', () => {
    const facts: Facts = { nodeVersion: 'v22.18.0', gitFound: true, folderWritable: true, queueError: null, queueFile: 'q', lockHeld: true, orchestrator: 'missing' };
    const checks = diagnose(facts);
    assert.equal(checks.find((c) => c.name === 'lock')?.ok, false);
    assert.match(checks.find((c) => c.name === 'orchestrator')!.detail, /beat/);
    assert.equal(checks.filter((c) => c.ok).length, checks.length - 2);
  });
});

describe('selftest', () => {
  let dir = '';
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

  test('the command center passes its own checks on this machine', () => {
    dir = mkdtempSync(join(tmpdir(), 'cmd-self-'));
    const checks = selftest(dir);
    assert.ok(checks.length >= 6);
    assert.deepEqual(checks.filter((c) => !c.ok).map((c) => `${c.name}: ${c.detail}`), []);
  });
});
