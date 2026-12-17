import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { toAnthropic, toolsToAnthropic } from '../src/providers/anthropic.ts';
import { Registry } from '../src/providers/registry.ts';
import { priceFor } from '../src/pricing.ts';

test('OpenAI-style messages become system text plus alternating turns, with tool results first in their user turn', () => {
  const a = toAnthropic([
    { role: 'system', content: 'be brief' },
    { role: 'user', content: 'fix it' },
    { role: 'assistant', content: 'looking', tool_calls: [{ id: 't1', function: { name: 'read_file', arguments: '{"path":"a.ts"}' } }] },
    { role: 'tool', tool_call_id: 't1', content: 'contents' },
    { role: 'user', content: 'and now?' },
  ]);
  assert.equal(a.system, 'be brief');
  assert.deepEqual(a.messages.map((m) => m.role), ['user', 'assistant', 'user']);
  assert.deepEqual(a.messages[1]!.content, [{ type: 'text', text: 'looking' }, { type: 'tool_use', id: 't1', name: 'read_file', input: { path: 'a.ts' } }]);
  assert.deepEqual(a.messages[2]!.content.map((b) => b.type), ['tool_result', 'text']);
});

test('function tools become input_schema tools', () => {
  const t = toolsToAnthropic([{ type: 'function', function: { name: 'finish', description: 'done', parameters: { type: 'object', properties: {} } } }]);
  assert.deepEqual(t, [{ name: 'finish', description: 'done', input_schema: { type: 'object', properties: {} } }]);
});

test('the anthropic provider calls /messages with x-api-key, maps tool use and usage, and prices the model', async () => {
  const seen: { url?: string; key?: string; version?: string; body?: Record<string, unknown> }[] = [];
  const server = http.createServer((req, res) => {
    let b = '';
    req.on('data', (c) => (b += c));
    req.on('end', () => {
      seen.push({ url: req.url, key: String(req.headers['x-api-key']), version: String(req.headers['anthropic-version']), ...(b ? { body: JSON.parse(b) } : {}) });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ stop_reason: 'tool_use', content: [{ type: 'text', text: 'ok' }, { type: 'tool_use', id: 'x', name: 'finish', input: { summary: 's' } }], usage: { input_tokens: 10, cache_read_input_tokens: 5, output_tokens: 7 } }));
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const home = mkdtempSync(join(tmpdir(), 'autobots-anthropic-'));
  const saved = { key: process.env.ANTHROPIC_API_KEY, url: process.env.AUTOBOTS_ANTHROPIC_BASE_URL };
  for (const k of ['ANTHROPIC_API_KEY', 'AUTOBOTS_ANTHROPIC_BASE_URL']) delete process.env[k];
  try {
    const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/v1`;
    writeFileSync(join(home, 'keys.json'), JSON.stringify({ anthropic: { vars: { ANTHROPIC_API_KEY: 'sk-test', AUTOBOTS_ANTHROPIC_BASE_URL: url } } }));
    const reg = new Registry(home);
    await reg.load();
    const out = await reg.chat([{ role: 'system', content: 's' }, { role: 'user', content: 'hi' }], [{ type: 'function', function: { name: 'finish', parameters: { type: 'object' } } }], new AbortController().signal, undefined, undefined, 'anthropic');
    assert.equal(out.provider, 'anthropic');
    assert.equal(out.message.content, 'ok');
    assert.deepEqual(out.message.tool_calls, [{ id: 'x', function: { name: 'finish', arguments: '{"summary":"s"}' } }]);
    assert.deepEqual(out.use, { model: 'claude-sonnet-5-5', in: 15, out: 7 });
    const call = seen.find((s) => s.url === '/v1/messages')!;
    assert.equal(call.key, 'sk-test');
    assert.equal(call.version, '2023-06-01');
    assert.equal(call.body?.model, 'claude-sonnet-5-5');
    assert.equal(call.body?.system, 's');
  } finally {
    if (saved.key !== undefined) process.env.ANTHROPIC_API_KEY = saved.key;
    if (saved.url !== undefined) process.env.AUTOBOTS_ANTHROPIC_BASE_URL = saved.url;
    server.closeAllConnections();
    server.close();
    rmSync(home, { recursive: true, force: true });
  }
});

test('current Claude models have prices', () => {
  assert.deepEqual(priceFor('anthropic', 'claude-sonnet-5-5'), [2, 10]);
  assert.deepEqual(priceFor('anthropic', 'claude-opus-5-5'), [4, 20]);
  assert.deepEqual(priceFor('anthropic', 'claude-haiku-5-5'), [0.1, 0.5]);
});
