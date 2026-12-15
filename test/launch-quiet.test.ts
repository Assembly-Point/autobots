import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig } from '../src/config.ts';
import { cleanup, DEMO_FILES, harness, makeRepo, sandbox } from './kit.ts';

test('launching turns scouting off, even when it was left on', async () => {
  const sb = sandbox();
  const demo = makeRepo(sb, 'demo', DEMO_FILES);
  const hx = await harness(sb, [demo.origin]);
  try {
    hx.store.mutate((s) => void (s.scouting = true));
    hx.runner.boot = () => new Promise(() => {}); // only the launch itself: no probes, no network
    hx.runner.start();
    assert.equal(hx.store.state.scouting, false);
    assert.equal(loadConfig(sb.home).orchestrator, false);
  } finally {
    await hx.close();
    cleanup(sb);
  }
});

test('a blocked scout idea is retried by itself only while scouting is on', { timeout: 120_000 }, async () => {
  const sb = sandbox();
  const demo = makeRepo(sb, 'demo', DEMO_FILES, { nodeModules: true });
  const hx = await harness(sb, [demo.origin]);
  try {
    const t = hx.runner.add({ repo: 'demo', prompt: 'Add the change file. FILE=change.txt', source: 'scout' })!;
    hx.store.mutate(() => Object.assign(hx.taskOf(t.id), { status: 'blocked', retryAt: 1 }));
    await hx.runner.drain();
    assert.equal(hx.taskOf(t.id).status, 'blocked');
    hx.store.mutate((s) => void (s.scouting = true));
    await hx.runner.drain();
    assert.equal(hx.taskOf(t.id).status, 'delivered');
  } finally {
    await hx.close();
    cleanup(sb);
  }
});
