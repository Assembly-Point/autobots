import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { findingsOf, formatQueue, formatStatus, fromDisk, fromLive, queueOrder, type Snapshot } from '../src/commandcenter.ts';
import { escalate, opsTools, propose, type OpsEnv } from '../src/opstools.ts';
import { MIN, NOW, task } from './cc-fixtures.ts';

const snap = (p: Partial<Snapshot>): Snapshot => ({ source: 'live', now: NOW, tasks: [], paused: false, tickAt: NOW - 2000, startedAt: NOW - 90 * MIN, pollMs: 5000, engines: [], timing: {}, repoOrder: [], ...p });

describe('command center', () => {
  it('orders the queue like the scheduler: priority, then project order, then age', () => {
    const tasks = [task({ id: 'late', repo: 'b', created: NOW - 1 * MIN }), task({ id: 'early', repo: 'b', created: NOW - 9 * MIN }), task({ id: 'top', repo: 'a', priority: 1 }), task({ id: 'ranked', repo: 'z', created: NOW }), task({ id: 'done', status: 'delivered' })];
    assert.deepEqual(queueOrder({ tasks, repoOrder: ['z'] }).map((t) => t.id), ['top', 'ranked', 'early', 'late']);
    assert.deepEqual(queueOrder({ tasks, repoOrder: [] }).map((t) => t.id), ['top', 'early', 'late', 'ranked']);
  });

  it('shows the queue, blocked tasks that come back by themselves, and the inbox', () => {
    const lines = formatQueue(snap({ tasks: [task({ id: 'q1', phase: 'waiting for an engine (claude: limit)' }), task({ id: 'b1', status: 'blocked', retryAt: NOW + 20 * MIN }), task({ id: 'i1', status: 'inbox' })] }));
    assert.match(lines[0]!, /^ {2}1\. q1 [^\n]*\n {7}waiting for an engine/);
    assert.ok(lines.some((l) => /b1 .* in 20 min/.test(l)));
    assert.ok(lines.some((l) => /1 more waits in the inbox/.test(l)));
    assert.deepEqual(formatQueue(snap({})), ['The queue is empty.']);
  });

  it('status says whether it runs, the counts and the problems', () => {
    const s = snap({ version: '0.1.1', tasks: [task({ id: 'r', status: 'running', attempts: [{ n: 1, engine: 'claude', startedAt: NOW - 3 * MIN }] }), task({ id: 'b', status: 'blocked', note: 'needs a key' })] });
    const text = formatStatus(s, findingsOf(s)).join('\n');
    assert.match(text, /^autobots is running 0\.1\.1, up 1 h 30 min, last tick 2 s ago\./);
    assert.match(text, /1 running · 0 queued · 1 blocked/);
    assert.match(text, /0 critical, 1 warning/);
    assert.match(text, /needs you: needs a key\n {5}→ autobots why b/);
  });

  it('reads state from disk when the server is down, without touching the file', () => {
    const home = mkdtempSync(join(tmpdir(), 'ab-cc-'));
    try {
      const body = JSON.stringify({ v: 1, tasks: [task({ id: 'r', status: 'running', attempts: [{ n: 1, engine: 'codex', startedAt: NOW - MIN }] })], paused: false, repoOrder: ['x'] });
      writeFileSync(join(home, 'state.json'), body);
      const s = fromDisk(home, NOW, 5000);
      assert.equal(s.source, 'disk');
      assert.deepEqual(s.repoOrder, ['x']);
      assert.deepEqual(findingsOf(s).map((f) => f.kind), ['orchestrator-down', 'interrupted']);
      assert.equal(readFileSync(join(home, 'state.json'), 'utf8'), body);
      // A broken or missing file is an empty list, not a crash.
      writeFileSync(join(home, 'state.json'), '{ broken');
      assert.deepEqual(fromDisk(home, NOW, 5000).tasks, []);
      assert.deepEqual(fromDisk(join(home, 'nope'), NOW, 5000).tasks, []);
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  it('takes the live view and its project order only when set by hand', () => {
    const live = { now: NOW, computer: { tickAt: NOW, startedAt: NOW - MIN, paused: true }, tasks: [], engines: [], timing: {}, manualOrder: false, repos: [{ name: 'b' }, { name: 'a' }] };
    assert.deepEqual(fromLive(live, 5000).repoOrder, []);
    assert.deepEqual(fromLive({ ...live, manualOrder: true }, 5000, { version: '1.2.3' }).repoOrder, ['b', 'a']);
    assert.equal(fromLive(live, 5000).paused, true);
  });
});

describe('ops tools', () => {
  const engines = [
    { name: 'claude', ready: true, reason: null, holdUntil: null, inOrder: true },
    { name: 'codex', ready: true, reason: null, holdUntil: null, inOrder: true },
  ];
  const fake = (s: Snapshot) => {
    const posts: [string, unknown][] = [];
    const env: OpsEnv = { snapshot: async () => s, post: async (p, b) => (posts.push([p, b]), { id: 'new1' }) };
    return { env, posts };
  };

  it('escalate picks an untried ready engine and retries the task with it', async () => {
    const stuck = task({ id: 'abc123', status: 'blocked', attempts: [{ n: 1, engine: 'codex', startedAt: NOW - 9 * MIN, endedAt: NOW - 5 * MIN, outcome: 'verify-failed' }] });
    const { env, posts } = fake(snap({ tasks: [stuck], engines }));
    assert.equal(await escalate(env, 'abc'), 'abc123 queued again with claude.');
    assert.deepEqual(posts, [['/api/tasks/abc123/apply', { type: 'retry_with_engine', value: 'claude' }]]);
  });

  it('escalate refuses when the server is down or nothing else is ready', async () => {
    const stuck = task({ id: 't', status: 'blocked', attempts: [{ n: 1, engine: 'codex', startedAt: NOW - 9 * MIN, endedAt: NOW - 5 * MIN, outcome: 'engine-error' }] });
    await assert.rejects(escalate(fake(snap({ source: 'disk', tasks: [stuck] })).env, 't'), /not running/);
    await assert.rejects(escalate(fake(snap({ tasks: [stuck], engines: [engines[1]!] })).env, 't'), /no other ready engine/);
  });

  it('propose sends each fix to the inbox with its key, and says when it was proposed before', async () => {
    const posts: unknown[] = [];
    let n = 0;
    const env = { post: async (_p: string, b: unknown) => (posts.push(b), { id: n++ ? undefined : 'p1' }) };
    const ps = [{ repo: 'app', key: 'insight:app:check:npm test', prompt: 'fix it' }, { repo: 'api', key: 'insight:api:check:lint', prompt: 'fix lint' }];
    assert.deepEqual(await propose(env, ps), ['proposed p1 in app (inbox): approve with autobots approve p1', 'already proposed before in api: insight:api:check:lint']);
    assert.deepEqual(posts[0], { repo: 'app', prompt: 'fix it', inbox: true, key: 'insight:app:check:npm test' });
    assert.match((await propose(env, []))[0]!, /Nothing to propose/);
  });

  it('the MCP tools answer from the same views and post the same actions', async () => {
    const { env, posts } = fake(snap({ tasks: [task({ id: 'q1' })] }));
    const tools = Object.fromEntries(opsTools(env).map((t) => [t.name, t]));
    assert.match(String(await tools.autobots_status!.run({})), /All clear/);
    assert.match(String(await tools.autobots_queue!.run({})), /1\. q1/);
    assert.match(String(await tools.autobots_task!.run({ id: 'q1' })), /No attempts yet/);
    assert.equal(await tools.autobots_add_task!.run({ repo: 'app', prompt: 'fix it' }), 'queued new1');
    assert.deepEqual(posts, [['/api/tasks', { repo: 'app', prompt: 'fix it' }]]);
  });
});
