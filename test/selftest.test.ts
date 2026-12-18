import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatCheck, sandboxFiles, selftest } from '../src/selftest.ts';

describe('selftest', () => {
  it('builds a sandbox that cannot run tasks or reach out', () => {
    const sb = sandboxFiles('/tmp/x', 4999);
    assert.equal(sb.state.paused, true);
    assert.equal(sb.config.port, 4999);
    assert.equal(sb.config.host, '127.0.0.1');
    assert.deepEqual([sb.config.ci, sb.config.autoqueue, sb.config.outsideFixes, sb.config.codeIndex], [false, false, false, false]);
    assert.ok(sb.repo.startsWith(sb.roots));
    assert.ok(!('publish' in sb.config));
  });

  it('formats a check with its outcome, detail and time', () => {
    assert.equal(formatCheck({ name: 'server starts', ok: true, detail: 'port 1', ms: 1234 }), '✓ server starts  (port 1)  1.2 s');
    assert.equal(formatCheck({ name: 'stops', ok: false, ms: 0 }), '✗ stops  0.0 s');
  });

  it('starts a throwaway autobots, drives it, stops it and finds its saved state', { timeout: 120_000 }, async () => {
    const r = await selftest();
    assert.deepEqual(r.checks.filter((c) => !c.ok), []);
    assert.ok(r.checks.length >= 9, `only ${r.checks.length} checks ran`);
  });
});
