import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { defaultDir, runCommand, type CommandContext } from '../src/command/cli.ts';
import { ExecutionQueue } from '../src/command/queue.ts';
import { findBuild, readBuilds } from '../src/command/builds.ts';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

function setup(over: Partial<CommandContext> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cmd-cli-'));
  dirs.push(dir);
  const out: string[] = [];
  const err: string[] = [];
  let t = Date.UTC(2026, 11, 18, 12);
  const ctx: CommandContext = {
    dir,
    cwd: dir,
    now: () => t,
    pid: 4242,
    isAlive: () => false,
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    ...over,
  };
  return { ctx, out, err, dir, tick: (ms: number) => (t += ms) };
}

describe('command center CLI', () => {
  test('the folder follows AUTOBOTS_HOME, and AUTOBOTS_COMMAND_DIR overrides it', () => {
    assert.equal(defaultDir({ AUTOBOTS_HOME: '/srv/ab' }), join('/srv/ab', 'command'));
    assert.equal(defaultDir({ AUTOBOTS_HOME: '/srv/ab', AUTOBOTS_COMMAND_DIR: '/tmp/x' }), '/tmp/x');
  });

  test('help lists the commands and unknown commands exit 2', async () => {
    const { ctx, out, err } = setup();
    assert.equal(await runCommand(['help'], ctx), 0);
    assert.match(out.join('\n'), /queue claim <owner>/);
    assert.equal(await runCommand(['nope'], ctx), 2);
    assert.match(err.join('\n'), /unknown command "nope"/);
  });

  test('status on an empty folder says the orchestrator was never seen, and --check fails', async () => {
    const { ctx, out } = setup();
    assert.equal(await runCommand(['status', '--check'], ctx), 1);
    assert.match(out.join('\n'), /Orchestrator: never seen/);
    assert.match(out.join('\n'), /Verdict: needs attention/);
  });

  test('beat then status shows the orchestrator alive and healthy', async () => {
    const { ctx, out, tick } = setup({ isAlive: () => true });
    assert.equal(await runCommand(['beat', 'runner'], ctx), 0);
    tick(3_000);
    out.length = 0;
    assert.equal(await runCommand(['status', '--check'], ctx), 0);
    assert.match(out.join('\n'), /Orchestrator: alive \(last beat 3s ago, runner\)/);
    assert.match(out.join('\n'), /Verdict: healthy/);
  });

  test('an agent claims, heartbeats and finishes a job through the CLI', async () => {
    const { ctx, out, err } = setup();
    assert.equal(await runCommand(['queue', 'add', 'write', 'the', 'docs', '--priority', '1'], ctx), 0);
    out.length = 0;
    assert.equal(await runCommand(['queue', 'claim', 'agent-x', '--lease-min', '5'], ctx), 0);
    const id = out[0]!.split(/\s+/)[0]!;
    assert.match(out[0]!, /running.*write the docs.*\[agent-x\]/);
    assert.equal(await runCommand(['queue', 'heartbeat', id, 'agent-x'], ctx), 0);
    assert.equal(await runCommand(['queue', 'done', id, 'agent-x'], ctx), 0);
    assert.equal(await runCommand(['queue', 'done', id, 'agent-x'], ctx), 1, 'finishing twice is an error');
    assert.match(err.at(-1)!, /is not running for agent-x/);
    assert.equal(new ExecutionQueue(join(ctx.dir, 'queue.json')).get(id).status, 'done');
  });

  test('a stalled agent is shown by status and reclaimed by the queue', async () => {
    const { ctx, out, tick } = setup();
    await runCommand(['queue', 'add', 'long job'], ctx);
    await runCommand(['queue', 'claim', 'ghost', '--lease-min', '1'], ctx);
    tick(2 * 60_000);
    out.length = 0;
    assert.equal(await runCommand(['status'], ctx), 0);
    assert.match(out.join('\n'), /Stalled: 1\n {2}job-\w+ long job \(owner ghost\)/);
    out.length = 0;
    assert.equal(await runCommand(['queue', 'reclaim'], ctx), 0);
    assert.match(out.join('\n'), /queued/);
  });

  test('bad input is refused with a message and exit 1', async () => {
    const { ctx, err } = setup();
    assert.equal(await runCommand(['queue', 'add', '--priority', '9', 'x'], ctx), 1);
    assert.match(err.at(-1)!, /--priority must be a whole number from 1 to 3/);
    assert.equal(await runCommand(['queue', 'list', 'bogus'], ctx), 1);
    assert.equal(await runCommand(['queue', 'retry', 'job-missing'], ctx), 1);
    assert.equal(await runCommand(['builds', '0'], ctx), 1);
  });

  test('a failing build is recorded, shown, and makes status unhealthy until it passes', async () => {
    let result = { code: 1, out: 'TS2322: type error on line 4\n', stdout: '', timedOut: false, aborted: false };
    const { ctx, out, err } = setup({ runner: async () => result });
    assert.equal(await runCommand(['build', 'typecheck'], ctx), 1);
    assert.match(out.join('\n'), /TS2322/);
    assert.match(err.at(-1)!, /typecheck failed .*exit 1/);
    assert.equal(readBuilds(join(ctx.dir, 'builds.jsonl'))[0]!.ok, false);

    out.length = 0;
    await runCommand(['builds'], ctx);
    assert.match(out.join('\n'), /FAIL\s+typecheck/);

    await runCommand(['beat'], ctx);
    out.length = 0;
    assert.equal(await runCommand(['status', '--check'], ctx), 1);
    assert.match(out.join('\n'), /Failing builds: typecheck \(1 in a row\)/);

    result = { code: 0, out: 'ok', stdout: 'ok', timedOut: false, aborted: false };
    assert.equal(await runCommand(['build', 'typecheck'], ctx), 0);
    out.length = 0;
    assert.equal(await runCommand(['status', '--check'], ctx), 0);
    assert.match(out.join('\n'), /Failing builds: none/);
  });

  test('a build that times out is a failure', async () => {
    const { ctx, err } = setup({ runner: async () => ({ code: null, out: '', stdout: '', timedOut: true, aborted: false }) });
    assert.equal(await runCommand(['build', 'test'], ctx), 1);
    assert.match(err.at(-1)!, /timed out/);
  });

  test('unknown builds are refused and the build list is fixed', async () => {
    const { ctx, err } = setup({ runner: async () => { throw new Error('should not run'); } });
    assert.equal(await runCommand(['build', 'deploy'], ctx), 1);
    assert.match(err.at(-1)!, /unknown build "deploy"/);
    assert.throws(() => findBuild('deploy'), /known: typecheck, lint, test/);
  });

  test('a damaged queue file makes every command fail loudly instead of losing jobs', async () => {
    const { ctx, err, dir } = setup();
    writeFileSync(join(dir, 'queue.json'), '[broken');
    assert.equal(await runCommand(['queue', 'list'], ctx), 1);
    assert.match(err.at(-1)!, /not valid JSON/);
  });
});

describe('command center edge cases', () => {
  test('an attempt budget of zero is refused by the CLI, and one is accepted', async () => {
    const { ctx, err } = setup();
    assert.equal(await runCommand(['queue', 'add', 'clamped', '--max-attempts', '0'], ctx), 1);
    assert.match(err.at(-1)!, /--max-attempts must be a whole number from 1 to 20/);
    assert.equal(await runCommand(['queue', 'add', 'one shot', '--max-attempts', '1'], ctx), 0);
  });

  test('the queue itself never keeps a budget below one attempt', () => {
    const { ctx } = setup();
    const q = new ExecutionQueue(join(ctx.dir, 'queue.json'));
    assert.equal(q.add('floor', { maxAttempts: 0 }).maxAttempts, 1);
  });

  test('a lease of zero minutes is refused, and so is a non-number', async () => {
    const { ctx, err } = setup();
    await runCommand(['queue', 'add', 'x'], ctx);
    assert.equal(await runCommand(['queue', 'claim', 'a', '--lease-min', '0'], ctx), 1);
    assert.match(err.at(-1)!, /--lease-min must be a whole number/);
    assert.equal(await runCommand(['queue', 'claim', 'a', '--lease-min', 'soon'], ctx), 1);
  });

  test('a flag that needs a value and is given none is refused', async () => {
    const { ctx, err } = setup();
    assert.equal(await runCommand(['queue', 'add', 'x', '--priority'], ctx), 1);
    assert.match(err.at(-1)!, /--priority needs a value/);
  });

  test('a build with no name says which builds exist', async () => {
    const { ctx, err } = setup();
    assert.equal(await runCommand(['build'], ctx), 1);
    assert.match(err.at(-1)!, /unknown build ""/);
  });

  test('insights on an empty folder says there is nothing to report', async () => {
    const { ctx, out } = setup();
    assert.equal(await runCommand(['insights'], ctx), 0);
    assert.deepEqual(out, ['No recurring problems found.']);
  });

  test('help names every command, including the newest ones', async () => {
    const { ctx, out } = setup();
    await runCommand(['help'], ctx);
    const text = out.join('\n');
    for (const word of ['status', 'beat', 'queue list', 'queue reclaim', 'build <', 'builds [n]', 'diagnose', 'selftest', 'insights']) {
      assert.ok(text.includes(word), `help mentions ${word}`);
    }
  });
});
