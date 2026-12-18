import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import type { CommandContext } from '../src/command/cli.ts';
import { commandTools } from '../src/command/tools.ts';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

function tools(over: Partial<CommandContext> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cmd-tools-'));
  dirs.push(dir);
  const ctx: CommandContext = { dir, cwd: dir, now: () => Date.UTC(2026, 11, 18), pid: 1, isAlive: () => false, out: () => {}, err: () => {}, ...over };
  const list = commandTools(ctx);
  const tool = (name: string): { run: (a: Record<string, unknown>) => Promise<string> } => {
    const t = list.find((x) => x.name === name);
    assert.ok(t, `tool ${name} exists`);
    return { run: async (a) => t!.run(a) };
  };
  return { tool, list };
}

describe('command center MCP tools', () => {
  test('every tool has a name, a description and required props that exist', () => {
    const { list } = tools();
    assert.deepEqual(list.map((t) => t.name), ['command_status', 'queue_list', 'queue_add', 'queue_claim', 'queue_heartbeat', 'queue_done', 'queue_fail', 'build_run', 'command_insights', 'builds_recent']);
    for (const t of list) {
      assert.ok(t.description.length > 20, t.name);
      for (const r of t.required) assert.ok(t.props[r], `${t.name} requires ${r}, which must be a prop`);
    }
  });

  test('an agent adds, claims, renews and finishes a job through the tools', async () => {
    const { tool } = tools();
    assert.match(await tool('queue_add').run({ title: 'write tests', priority: 1 }), /p1 +queued/);
    const claimed = await tool('queue_claim').run({ owner: 'claude-7' });
    const id = claimed.split(/\s+/)[0]!;
    assert.match(claimed, /\[claude-7\]/);
    assert.match(await tool('queue_heartbeat').run({ id, owner: 'claude-7' }), /running/);
    assert.match(await tool('queue_done').run({ id, owner: 'claude-7' }), /done/);
    assert.equal(await tool('queue_claim').run({ owner: 'claude-7' }), 'no queued job');
  });

  test('a wrong owner is an error the agent can read', async () => {
    const { tool } = tools();
    await tool('queue_add').run({ title: 'mine' });
    const id = (await tool('queue_claim').run({ owner: 'a' })).split(/\s+/)[0]!;
    await assert.rejects(tool('queue_done').run({ id, owner: 'b' }), /is not running for b/);
    await assert.rejects(tool('queue_list').run({ status: 'nonsense' }), /unknown status/);
  });

  test('queue_fail records the reason and status reports it', async () => {
    const { tool } = tools();
    await tool('queue_add').run({ title: 'risky', priority: 3 });
    const id = (await tool('queue_claim').run({ owner: 'a' })).split(/\s+/)[0]!;
    await tool('queue_fail').run({ id, owner: 'a', reason: 'tests red' });
    assert.match(await tool('queue_list').run({ status: 'queued' }), /tests red/);
  });

  test('build_run reports a failing check as an error, and builds_recent lists it', async () => {
    const { tool } = tools({ runner: async () => ({ code: 2, out: 'boom', stdout: '', timedOut: false, aborted: false }) });
    await assert.rejects(tool('build_run').run({ name: 'lint' }), /boom/);
    assert.match(await tool('builds_recent').run({ n: 5 }), /FAIL\s+lint/);
    await assert.rejects(tool('build_run').run({ name: 'deploy' }), /unknown build/);
  });
});
