import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STALLED_BYTES, sendState } from '../src/sse.ts';

test('a dashboard that keeps reading gets every frame, a stalled one stops piling up', () => {
  const sent: string[] = [];
  const client = { writableLength: 0, write: (s: string) => sent.push(s) };
  assert.equal(sendState(client, 'a'), true);
  client.writableLength = STALLED_BYTES + 1;
  assert.equal(sendState(client, 'b'), false);
  // Once it drains, the next frame (the whole state again) goes out.
  client.writableLength = 0;
  assert.equal(sendState(client, 'c'), true);
  assert.deepEqual(sent, ['a', 'c']);
});
