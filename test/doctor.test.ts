import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { checkConfig, checkDisk, checkPort, formatReport, MIN_FREE_BYTES } from '../src/doctor.ts';

/** Runs `fn` while a local server holds a port. */
async function withServer(handler: RequestListener, fn: (port: number) => Promise<void>) {
  const s = createServer(handler);
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r));
  try {
    await fn((s.address() as AddressInfo).port);
  } finally {
    s.closeAllConnections();
    await new Promise((r) => s.close(r));
  }
}

describe('doctor: port', () => {
  it('passes on a free port', async () => {
    let port = 0;
    await withServer(() => {}, async (p) => void (port = p));
    assert.equal((await checkPort('127.0.0.1', port)).status, 'ok');
  });

  it('fails when another program holds the port, with a command for this system', async () => {
    await withServer((_q, res) => res.end('hello'), async (port) => {
      const c = await checkPort('127.0.0.1', port, 'linux');
      assert.equal(c.status, 'fail');
      assert.equal(c.required, true);
      assert.ok(c.fix!.includes(`lsof -i :${port}`));
      assert.ok((await checkPort('127.0.0.1', port, 'win32')).fix!.includes(`findstr :${port}`));
    });
  });

  it('passes when autobots itself holds the port, with or without a token', async () => {
    for (const [code, body] of [[200, { running: [] }], [401, { error: { code: 'auth_required' } }]] as const) {
      await withServer((_q, res) => res.writeHead(code).end(JSON.stringify(body)), async (port) => {
        assert.equal((await checkPort('127.0.0.1', port)).status, 'ok');
      });
    }
  });

  it('fails instead of throwing on an impossible port', async () => {
    assert.equal((await checkPort('127.0.0.1', 70000)).status, 'fail');
  });
});

describe('doctor: config and disk', () => {
  it('accepts a missing or valid config.json and fails on one that startup would ignore', () => {
    const home = mkdtempSync(join(tmpdir(), 'ab-doctor-test-'));
    try {
      assert.equal(checkConfig(home).status, 'ok');
      for (const [body, status] of [['{"port":4800}', 'ok'], ['{"port":4800,}', 'fail'], ['[]', 'fail']] as const) {
        writeFileSync(join(home, 'config.json'), body);
        assert.equal(checkConfig(home).status, status, body);
      }
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  it('fails below the minimum free space and does not fail when it cannot be read', () => {
    assert.equal(checkDisk('/d', () => MIN_FREE_BYTES).status, 'ok');
    assert.equal(checkDisk('/d', () => MIN_FREE_BYTES - 1).status, 'fail');
    assert.equal(checkDisk('/d', () => { throw new Error('no statfs'); }).status, 'off');
    assert.equal(checkDisk(tmpdir()).text.includes('GB free'), true);
  });
});

describe('doctor: report', () => {
  it('prints each check on one line under its section, with the fix only when it is needed', () => {
    const r = formatReport([
      { title: 'System', checks: [{ status: 'ok', required: true, text: 'Node 24', fix: 'unused' }, { status: 'fail', text: 'gh:\nmissing', fix: 'install gh' }] },
      { title: 'Empty', checks: [] },
    ]);
    assert.deepEqual(r.text.split('\n'), ['System', '  ✓ Node 24', '  ✗ gh: missing (optional) → install gh', '', '✓ Ready: every required check passed. 1 optional check failed.']);
    assert.equal(r.ok, true);
  });

  it('is not ok when a required check failed', () => {
    const r = formatReport([{ title: 'System', checks: [{ status: 'fail', required: true, text: 'git', fix: 'install git' }] }]);
    assert.equal(r.ok, false);
    assert.match(r.text, /1 required check failed/);
  });
});
