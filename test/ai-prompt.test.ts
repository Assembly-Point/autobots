import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { buildPrompt, likelyFile, redact, safeUrl } = await import('../ui/lib/' + 'ai-prompt.js');

describe('ai-prompt', () => {
  it('redacts tokens, passwords, emails and user names in paths', () => {
    const out = redact('Bearer abcdef1234567890 sk-abcdefghijklmnop1234 password=hunter2 a@b.com C:\\Users\\alex\\x ?token=zzzzz');
    for (const bad of ['abcdef1234567890', 'sk-abc', 'hunter2', 'a@b.com', 'alex', 'zzzzz']) assert.ok(!out.includes(bad), bad);
    assert.ok(out.includes('C:\\Users\\<user>\\x'));
  });
  it('strips the query string from a request URL', () => {
    assert.equal(safeUrl('/api/x?key=abc&y=1'), '/api/x?[query removed]');
  });
  it('builds the prompt with the opening line, error details, context, last 10 actions and likely file', () => {
    const actions = Array.from({ length: 12 }, (_, n) => `act${n}.`);
    const p = buildPrompt({ version: '1.2.3', commit: 'abc123', message: 'boom token=SECRET123456', status: 500, method: 'POST', url: '/api/run?key=k', body: '{"error":"x"}', stack: 'Error: boom\n at f (C:\\Users\\bob\\repo\\src\\ask.ts:42:7)', screen: '#ide', env: 'Chrome', actions, at: new Date('2026-12-11T10:00:00Z') });
    assert.ok(p.startsWith('This error happened in autobots 1.2.3. Find the cause and fix it.'));
    assert.ok(!p.includes('SECRET123456') && !p.includes('bob') && !p.includes('key=k'));
    assert.match(p, /HTTP status: 500/);
    assert.match(p, /POST \/api\/run\?\[query removed\]/);
    assert.match(p, /2026-12-11T10:00:00.000Z/);
    assert.ok(p.includes('act11.') && p.includes('act2.') && !p.includes('act1.') && !p.includes('act0.'));
    assert.match(p, /## Likely place\nsrc\/ask\.ts:42/);
    assert.equal(likelyFile('nothing here'), '');
  });
});
