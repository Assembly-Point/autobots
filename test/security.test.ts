import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { loadConfig } from '../src/config.ts';
import { Registry } from '../src/providers/registry.ts';
import { builtin } from '../src/providers/builtin.ts';
import { Runner } from '../src/runner.ts';
import { MIN_NETWORK_TOKEN, startServer } from '../src/server.ts';
import { Log, Store } from '../src/store.ts';
import { sessionCookie } from '../src/session.ts';

// Keep the developer's own token and provider keys out of the fixtures.
delete process.env.AUTOBOTS_TOKEN;
for (const v of builtin.flatMap((b) => b.vars)) delete process.env[v];

const TOKEN = 'test-token-0123456789abcdef';

// Node's server closes idle keep-alive sockets after 5 s; on a slow runner the client can pick one just as it closes (ECONNRESET).
// Reads are safe to repeat, so retry them once; writes are never retried, which would double-count the throttle tests.
const plainFetch = globalThis.fetch;
globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  try {
    return await plainFetch(input, init);
  } catch (e) {
    if ((init?.method ?? 'GET') !== 'GET') throw e;
    return plainFetch(input, init);
  }
}) as typeof fetch;

async function boot(over: Parameters<typeof loadConfig>[1] = {}) {
  const base = mkdtempSync(join(tmpdir(), 'autobots-sec-'));
  const keyless = builtin.filter((b) => b.keyless).map((b) => b.id);
  const cfg = loadConfig(join(base, 'home'), { roots: [], disabledProviders: keyless, ...over });
  cfg.port = 0;
  const store = new Store(cfg.home);
  const registry = new Registry(cfg.home, cfg.disabledProviders);
  await registry.load();
  const runner = new Runner(cfg, store, new Log(cfg.home), registry);
  store.mutate((s) => void (s.paused = true));
  return { base, cfg, runner, store };
}

describe('server security', () => {
  let t: Awaited<ReturnType<typeof boot>>;
  let srv: Awaited<ReturnType<typeof startServer>>;
  let url = '';
  before(async () => {
    t = await boot({ token: TOKEN });
    srv = await startServer(t.runner);
    url = `http://127.0.0.1:${srv.port}`;
  });
  after(async () => {
    await srv.close();
    t.store.flush();
    try { rmSync(t.base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* temp dir */ }
  });

  it('answers 401 on every private route when no token is sent (the route table comes from the OpenAPI document)', async () => {
    const doc = (await (await fetch(`${url}/api/openapi.json`, { headers: { authorization: `Bearer ${TOKEN}` } })).json()) as { paths: Record<string, Record<string, unknown>> };
    // Open on purpose: the sign-in exchange, the vetting handshake, and the public API description and liveness probe.
    const open = new Set(['/api/login', '/api/hello', '/health', '/docs', '/openapi.json']);
    const checked: string[] = [];
    for (const [path, methods] of Object.entries(doc.paths)) {
      if (open.has(path)) continue;
      for (const method of Object.keys(methods)) {
        const real = path.replace(/\{\w+\}/g, 'x');
        if (real === '/api/events' || real === '/api/requests/stream') continue; // streams: covered by the 401 on the same auth gate below
        const res = await fetch(url + real, { method: method.toUpperCase(), headers: { 'x-autobots': '1', 'content-type': 'application/json' }, body: method === 'post' ? '{}' : undefined });
        assert.equal(res.status, 401, `${method.toUpperCase()} ${real} must need the token`);
        checked.push(`${method} ${real}`);
      }
    }
    assert.ok(checked.length > 60, `only ${checked.length} routes were checked`);
    for (const stream of ['/api/events', '/api/requests/stream']) assert.equal((await fetch(url + stream)).status, 401, stream);
  });

  it('refuses a wrong or empty bearer token and a forged session cookie, on every provider passthrough too', async () => {
    for (const path of ['/api/state', '/v1/models', '/v1/chat/completions', '/anthropic/v1/messages', '/gemini/v1/models', '/openai/v1/models', '/api/files/read?repo=x&path=.env', '/evidence/a.png']) {
      for (const headers of [{ authorization: 'Bearer wrong' }, { authorization: 'Bearer ' }, { authorization: TOKEN }, { cookie: 'ab_session=a.b.c' }, { cookie: `ab_session=${sessionCookie('another-token').split(';')[0]!.split('=')[1]}` }] as Record<string, string>[]) {
        const res = await fetch(url + path, { method: path.includes('chat') || path.includes('messages') ? 'POST' : 'GET', headers: { ...headers, 'x-autobots': '1' }, body: path.includes('chat') || path.includes('messages') ? '{}' : undefined });
        assert.equal(res.status, 401, `${path} with ${JSON.stringify(headers).slice(0, 40)}`);
      }
    }
  });

  it('blocks a browser POST that lacks the x-autobots header even with a valid token (CSRF)', async () => {
    const res = await fetch(`${url}/api/tasks`, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'text/plain' }, body: '{}' });
    assert.equal(res.status, 403);
  });

  it('refuses a body over the limit with 413 and a malformed one with 400', async () => {
    const headers = { authorization: `Bearer ${TOKEN}`, 'x-autobots': '1', 'content-type': 'application/json' };
    assert.equal((await fetch(`${url}/api/tasks`, { method: 'POST', headers, body: JSON.stringify({ repo: 'x', prompt: 'p'.repeat(300_000) }) })).status, 413);
    assert.equal((await fetch(`${url}/api/tasks`, { method: 'POST', headers, body: '{not json' })).status, 400);
  });

  it('cannot read files outside a project (path traversal, absolute paths, secrets folders)', async () => {
    const headers = { authorization: `Bearer ${TOKEN}` };
    for (const p of ['../../etc/passwd', '..%2f..%2fetc%2fpasswd', '/etc/passwd', 'C:\\Windows\\win.ini', '.git/config', 'node_modules/x']) {
      const res = await fetch(`${url}/api/files/read?repo=nope&path=${encodeURIComponent(p)}`, { headers });
      assert.ok(res.status === 400 || res.status === 404, `${p} gave ${res.status}`);
    }
    // The dashboard's own static server must stay inside ui/.
    for (const p of ['/..%2f..%2fpackage.json', '/%2e%2e/package.json', '/../package.json', '/..\\package.json']) {
      const res = await fetch(url + p);
      assert.ok(res.status === 404 || res.status === 400 || res.status === 403, `${p} gave ${res.status}`);
      assert.ok(!(await res.text()).includes('"name": "autobots"'), `${p} leaked package.json`);
    }
  });

  it('sends security headers on JSON, files and errors', async () => {
    for (const path of ['/', '/api/state', '/api/nothing', '/health']) {
      const res = await fetch(url + path, { headers: { authorization: `Bearer ${TOKEN}` } });
      await res.arrayBuffer();
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff', path);
      assert.equal(res.headers.get('x-frame-options'), 'DENY', path);
      assert.equal(res.headers.get('referrer-policy'), 'no-referrer', path);
      assert.match(res.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/, path);
    }
  });

  it('allows only its own script files, and every page works under that policy', async () => {
    const headers = { authorization: `Bearer ${TOKEN}` };
    for (const path of ['/', '/brand/', '/changelog/', '/status/']) {
      const res = await fetch(url + path, { headers });
      assert.match(res.headers.get('content-security-policy') ?? '', /default-src 'none'; script-src 'self';/, path);
      const inline = [...(await res.text()).matchAll(/<script\b([^>]*)>/g)].filter((m) => !/\bsrc=/.test(m[1]!));
      assert.equal(inline.length, 0, `${path} has an inline script the CSP would block`);
    }
    const docs = await fetch(`${url}/docs`);
    assert.doesNotMatch(docs.headers.get('content-security-policy') ?? '', /unsafe-eval|script-src[^;]*'unsafe-inline'|script-src[^;]*\*/);
    assert.match(await docs.text(), /<script src="https:[^"]+" integrity="sha256-/);
  });

  it('never answers CORS: no preflight grant and no Access-Control-Allow-Origin on any response', async () => {
    const pre = await fetch(`${url}/api/tasks`, { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } });
    assert.equal(pre.headers.get('access-control-allow-origin'), null);
    assert.notEqual(pre.status, 200);
    const res = await fetch(`${url}/api/state`, { headers: { origin: 'https://evil.example', authorization: `Bearer ${TOKEN}` } });
    assert.equal(res.headers.get('access-control-allow-origin'), null);
  });

  it('marks the session cookie Secure behind an HTTPS proxy and always HttpOnly and SameSite=Strict', async () => {
    const login = (headers: Record<string, string>) => fetch(`${url}/api/login`, { method: 'POST', headers: { 'x-autobots': '1', 'content-type': 'application/json', ...headers }, body: JSON.stringify({ token: TOKEN }) });
    const plain = (await login({})).headers.getSetCookie().join('\n');
    assert.match(plain, /ab_session=.*HttpOnly; SameSite=Strict/);
    assert.doesNotMatch(plain, /Secure/);
    const proxied = (await login({ 'x-forwarded-proto': 'https' })).headers.getSetCookie().join('\n');
    assert.match(proxied, /ab_session=.*; Secure/);
  });

  it('throttles wrong tokens at sign-in after five tries', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await fetch(`${url}/api/login`, { method: 'POST', headers: { 'x-autobots': '1', 'content-type': 'application/json' }, body: JSON.stringify({ token: `wrong-${i}` }) })).status);
    assert.deepEqual(statuses.slice(0, 5), [401, 401, 401, 401, 401]);
    assert.equal(statuses[6], 429);
  });
});

describe('network binding', () => {
  it(`refuses a token shorter than ${MIN_NETWORK_TOKEN} characters when the server listens beyond this computer`, async () => {
    const t = await boot({ host: '0.0.0.0', token: 'short-token' });
    try {
      await assert.rejects(startServer(t.runner), /token shorter than 16/);
    } finally {
      t.store.flush();
      try { rmSync(t.base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* temp dir */ }
    }
  });

  it('listens on 127.0.0.1 by default and answers only loopback Host names', async () => {
    const t = await boot({ token: TOKEN });
    const s = await startServer(t.runner);
    try {
      assert.equal(t.cfg.host, '127.0.0.1');
      assert.equal(s.server.address() && typeof s.server.address() === 'object' ? (s.server.address() as { address: string }).address : '', '127.0.0.1');
      // fetch() cannot override Host, so send it by hand.
      const status = await new Promise<number>((resolve, reject) => {
        const req = request({ host: '127.0.0.1', port: s.port, path: '/api/state', headers: { authorization: `Bearer ${TOKEN}`, host: 'evil.example' } }, (res) => { res.resume(); resolve(res.statusCode ?? 0); });
        req.on('error', reject);
        req.end();
      });
      assert.equal(status, 403);
    } finally {
      await s.close();
      t.store.flush();
      try { rmSync(t.base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* temp dir */ }
    }
  });
});

describe('state backups', () => {
  it('keeps one copy of state.json a day, the newest seven, and starts from the saved state when the file is damaged', async () => {
    const { mkdirSync, readdirSync, writeFileSync } = await import('node:fs');
    const { Store, backupState, STATE_BACKUPS } = await import('../src/store.ts');
    const home = mkdtempSync(join(tmpdir(), 'autobots-bak-'));
    try {
      const first = new Store(home);
      first.mutate((s) => void (s.paused = true));
      first.flush();
      const second = new Store(home); // loading a good file takes today's backup
      const today = readdirSync(home).filter((n) => n.startsWith('state.json.bak-'));
      assert.equal(today.length, 1);
      assert.equal(second.state.paused, true);
      for (let d = 1; d <= 10; d++) backupState(join(home, 'state.json'), `2026-01-${String(d).padStart(2, '0')}`);
      const kept = readdirSync(home).filter((n) => n.startsWith('state.json.bak-'));
      assert.equal(kept.length, STATE_BACKUPS);
      assert.ok(kept.includes(today[0]!), 'the newest copy survives');
      // A damaged state.json is moved aside, never overwritten, and the last backup stays restorable.
      writeFileSync(join(home, 'state.json'), '{broken');
      new Store(home);
      assert.ok(readdirSync(home).some((n) => n.startsWith('state.json.bad-')));
      assert.ok(kept.every((n) => readdirSync(home).includes(n)));
      mkdirSync(join(home, 'x'), { recursive: true });
    } finally {
      rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  });
});

describe('assistant page reader', () => {
  it('refuses a public-looking name that resolves to this computer or its network, and any one of several addresses', async () => {
    const { readWebPage } = await import('../src/asktools.ts');
    const signal = new AbortController().signal;
    for (const addresses of [['127.0.0.1'], ['10.0.0.5'], ['93.184.216.34', '192.168.1.20'], ['::1'], ['169.254.169.254']]) {
      await assert.rejects(readWebPage('https://rebind.example.test/', signal, 1000, async () => addresses), /local network/, addresses.join());
    }
  });
});
