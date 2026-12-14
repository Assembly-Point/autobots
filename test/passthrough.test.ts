import assert from 'node:assert/strict';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { anthropicPassthrough, geminiPassthrough, imageRoute, passthrough } from '../src/passthrough.ts';
import type { Registry } from '../src/providers/registry.ts';
import type { Resolved } from '../src/providers/types.ts';

/** A fake upstream provider: echoes what it received, and streams an SSE answer on /v1/stream. */
let upstream: Server;
let upstreamBase: string;
let proxy: Server;
let proxyBase: string;
/** Set per test: what the proxy does with the request. */
let handle: (req: IncomingMessage, res: ServerResponse) => unknown = () => {};

/** JSON answers of the fake image backends, by path. */
let fakes: Record<string, () => unknown> = {};

const listen = (server: Server) => new Promise<string>((resolve) => {
  server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`));
});

before(async () => {
  // A shell with AI Horde turned on must not make these tests call it.
  delete process.env.AUTOBOTS_AI_HORDE;
  upstream = createServer(async (req, res) => {
    if (req.url?.startsWith('/v1/stream')) {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      res.write('data: one\n\n');
      await new Promise((r) => setTimeout(r, 50));
      res.write('data: two\n\n');
      res.end('data: [DONE]\n\n');
      return;
    }
    const fake = fakes[req.url ?? ''];
    if (fake) return void res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(fake()));
    if (/^\/(cf|poll|horde)\//.test(req.url ?? '')) return void res.writeHead(500).end('down');
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    res.writeHead(201, { 'content-type': 'application/json', 'x-upstream': 'yes' });
    res.end(JSON.stringify({ method: req.method, url: req.url, headers: req.headers, body: Buffer.concat(chunks).toString() }));
  });
  upstreamBase = await listen(upstream);
  proxy = createServer((req, res) => {
    Promise.resolve(handle(req, res)).catch((e) => {
      res.statusCode = 500;
      res.end(String(e));
    });
  });
  proxyBase = await listen(proxy);
});

after(() => {
  upstream.close();
  proxy.close();
});

/** A registry stand-in with just what passthrough reads: usable() and the providers' keys. */
function fakeRegistry(list: Partial<Resolved>[]): Registry {
  const full = list.map((p) => ({ id: '', name: '', baseUrl: '', model: '', key: '', priority: 50, ...p }) as Resolved);
  return { usable: () => full } as unknown as Registry;
}

describe('passthrough', () => {
  it('forwards method, path, query, body and headers, merges auth, drops hop-by-hop and the autobots token', async () => {
    handle = (req, res) => passthrough(req, res, {
      upstream: `${upstreamBase}/v1/echo`,
      headers: { 'x-provider-auth': 'secret-key' },
    });
    const res = await fetch(`${proxyBase}/anything?x=1`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer autobots-token', 'x-custom': 'kept' },
      body: JSON.stringify({ model: 'm', messages: [] }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.headers.get('x-upstream'), 'yes');
    const seen = (await res.json()) as { method: string; url: string; headers: Record<string, string>; body: string };
    assert.equal(seen.method, 'POST');
    assert.equal(seen.url, '/v1/echo?x=1');
    assert.equal(seen.body, JSON.stringify({ model: 'm', messages: [] }));
    assert.equal(seen.headers['content-type'], 'application/json');
    assert.equal(seen.headers['x-custom'], 'kept');
    assert.equal(seen.headers['x-provider-auth'], 'secret-key');
    assert.equal(seen.headers.authorization, undefined, 'the autobots token must not reach the provider');
    assert.equal(seen.headers['accept-encoding'], 'identity');
  });

  it('pipes a streamed (SSE) answer back as it is produced', async () => {
    handle = (req, res) => passthrough(req, res, { upstream: `${upstreamBase}/v1/stream` });
    const res = await fetch(`${proxyBase}/v1/stream`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /text\/event-stream/);
    assert.equal(await res.text(), 'data: one\n\ndata: two\n\ndata: [DONE]\n\n');
  });

  it('sends a body the server already read', async () => {
    handle = (req, res) => passthrough(req, res, { upstream: `${upstreamBase}/v1/echo`, body: { prompt: 'a cat' } });
    const res = await fetch(`${proxyBase}/x`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    const seen = (await res.json()) as { body: string; headers: Record<string, string> };
    assert.equal(seen.body, JSON.stringify({ prompt: 'a cat' }));
    assert.equal(seen.headers['content-type'], 'application/json');
  });

  it('answers 502 when the upstream cannot be reached', async () => {
    handle = (req, res) => passthrough(req, res, { upstream: 'http://127.0.0.1:1/v1/none' });
    const res = await fetch(`${proxyBase}/x`);
    assert.equal(res.status, 502);
    assert.match(((await res.json()) as { error: { message: string } }).error.message, /upstream unreachable/);
  });
});

describe('image routes', () => {
  it('relays to the paid image provider when no free backend is set up, skipping providers that make no images', async () => {
    const registry = fakeRegistry([
      { id: 'local', baseUrl: 'http://localhost:1234/v1', key: '' },
      { id: 'groq', baseUrl: `${upstreamBase}/groq/v1`, key: 'groq-key', priority: 40 },
      { id: 'openai', baseUrl: `${upstreamBase}/v1/`, key: 'openai-key', priority: 90 },
    ]);
    handle = (req, res) => imageRoute(req, res, registry, 'generations', { prompt: 'a fox' });
    const res = await fetch(`${proxyBase}/ai/v1/images/generations`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(res.status, 201);
    const seen = (await res.json()) as { url: string; body: string; headers: Record<string, string> };
    assert.equal(seen.url, '/v1/images/generations');
    assert.equal(seen.headers.authorization, 'Bearer openai-key');
    assert.equal(seen.body, JSON.stringify({ prompt: 'a fox' }));
  });

  it('streams an edits request through when no body was read', async () => {
    const registry = fakeRegistry([{ id: 'openai', baseUrl: `${upstreamBase}/v1`, key: 'openai-key' }]);
    handle = (req, res) => imageRoute(req, res, registry, 'edits');
    const res = await fetch(`${proxyBase}/ai/v1/images/edits`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"image":"x"}' });
    const seen = (await res.json()) as { url: string; body: string; headers: Record<string, string> };
    assert.equal(seen.url, '/v1/images/edits');
    assert.equal(seen.body, '{"image":"x"}');
    assert.equal(seen.headers.authorization, 'Bearer openai-key');
  });

  const generate = () => fetch(`${proxyBase}/ai/v1/images/generations`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const free = () => fakeRegistry([
    { id: 'pollinations', baseUrl: `${upstreamBase}/poll/v1`, key: 'po-key' },
    { id: 'cloudflare', baseUrl: `${upstreamBase}/cf/ai/v1`, key: 'cf-key' },
  ]);

  it('makes images on Cloudflare first', async () => {
    fakes = { '/cf/ai/run/@cf/black-forest-labs/flux-1-schnell': () => ({ result: { image: 'Q0Y=' } }) };
    handle = (req, res) => imageRoute(req, res, free(), 'generations', '{"prompt":"a fox","n":2}');
    const res = await generate();
    assert.equal(res.headers.get('x-autobots-image-provider'), 'cloudflare');
    assert.deepEqual(((await res.json()) as { data: unknown }).data, [{ b64_json: 'Q0Y=' }, { b64_json: 'Q0Y=' }]);
  });

  it('falls back to Pollinations, then answers 502 naming each failure', async () => {
    fakes = { '/poll/v1/images/generations': () => ({ data: [{ b64_json: 'UE8=' }] }) };
    handle = (req, res) => imageRoute(req, res, free(), 'generations', { prompt: 'a fox' });
    const ok = await generate();
    assert.equal(ok.headers.get('x-autobots-image-provider'), 'pollinations');
    fakes = {};
    const bad = await generate();
    assert.equal(bad.status, 502);
    assert.match(((await bad.json()) as { error: { message: string } }).error.message, /cloudflare: .*; pollinations: /);
  });

  it('queues on AI Horde when turned on, and returns its image', async () => {
    fakes = {
      '/horde/generate/async': () => ({ id: 'job1' }),
      '/horde/generate/check/job1': () => ({ done: true }),
      '/horde/generate/status/job1': () => ({ generations: [{ img: 'SEQ=' }] }),
    };
    handle = (req, res) => imageRoute(req, res, fakeRegistry([]), 'generations', { prompt: 'a fox' }, { horde: { url: `${upstreamBase}/horde`, pollMs: 1 } });
    const res = await generate();
    assert.deepEqual(((await res.json()) as { data: unknown }).data, [{ b64_json: 'SEQ=' }]);
  });

  it('goes straight to the paid provider for a paid model', async () => {
    const registry = fakeRegistry([
      { id: 'cloudflare', baseUrl: `${upstreamBase}/cf/ai/v1`, key: 'cf-key' },
      { id: 'openai', baseUrl: `${upstreamBase}/v1`, key: 'openai-key' },
    ]);
    handle = (req, res) => imageRoute(req, res, registry, 'generations', { prompt: 'a fox', model: 'gpt-image-1' });
    assert.equal(((await (await generate()).json()) as { url: string }).url, '/v1/images/generations');
  });

  it('answers 503 when no provider can make images', async () => {
    handle = (req, res) => imageRoute(req, res, fakeRegistry([{ id: 'local', baseUrl: 'http://localhost:1234/v1', key: '' }]), 'generations', {});
    const res = await fetch(`${proxyBase}/ai/v1/images/generations`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(res.status, 503);
    assert.equal(((await res.json()) as { error: { code: string } }).error.code, 'no_image_provider');
  });
});

describe('anthropic and gemini passthrough', () => {
  it('answers 503 naming the missing Anthropic key', async () => {
    handle = (req, res) => anthropicPassthrough(req, res, fakeRegistry([]));
    const res = await fetch(`${proxyBase}/anthropic/v1/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(res.status, 503);
    const body = (await res.json()) as { error: { message: string; code: string } };
    assert.equal(body.error.code, 'missing_key');
    assert.match(body.error.message, /ANTHROPIC_API_KEY/);
  });

  it('answers 503 naming the missing Gemini key', async () => {
    handle = (req, res) => geminiPassthrough(req, res, fakeRegistry([]));
    const missing = await fetch(`${proxyBase}/gemini/v1beta/models`);
    assert.equal(missing.status, 503);
    assert.match(((await missing.json()) as { error: { message: string } }).error.message, /GEMINI_API_KEY/);
  });
});
