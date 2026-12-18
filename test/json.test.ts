import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { readJson } = await import('../ui/lib/' + 'json.js');

describe('reading a reply as JSON', () => {
  it('parses JSON and treats an empty body as an empty object', () => {
    assert.deepEqual(readJson('{"tasks":[1]}', { ok: true, status: 200 }), { tasks: [1] });
    assert.deepEqual(readJson('  ', { ok: true, status: 204 }), {});
  });

  it('fails on a good answer whose body is not JSON, instead of passing an empty state on', () => {
    assert.throws(() => readJson('<html>proxy login</html>', { ok: true, status: 200 }), /could not be read \(HTTP 200\)/);
  });

  it('ignores an unreadable body on a failed answer, so the HTTP status is the error', () => {
    assert.deepEqual(readJson('Bad gateway', { ok: false, status: 502 }), {});
  });
});
