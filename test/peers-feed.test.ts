import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, describe, it } from 'node:test';
import type { Config } from '../src/config.ts';
import { Peers } from '../src/peers.ts';
import type { Log } from '../src/store.ts';

// A fake linked computer whose task list can be made to fail while its summary still answers.
let feedOk = true;
const server: Server = createServer((req, res) => {
  res.setHeader('content-type', 'application/json');
  if (req.url === '/api/summary') return res.end(JSON.stringify({ name: 'laptop' }));
  if (req.url === '/api/peer/feed') {
    if (!feedOk) return (res.statusCode = 500), res.end('{}');
    return res.end(JSON.stringify({ tasks: [{ id: 'p1', title: 'Remote task', repo: 'web', status: 'running', updated: 1, actions: [] }], repos: ['web'], paused: false }));
  }
  res.statusCode = 404;
  res.end('{}');
});
await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => server.close());

describe('a linked computer whose task list fails', () => {
  it('keeps the last list and marks it stale, then clears the mark once the list answers again', async () => {
    const cfg = { peers: [{ name: 'laptop', url }], ignoredPeers: [], token: '', discovery: false, home: '/nonexistent' } as unknown as Config;
    const log = { add: () => {} } as unknown as Log;
    const peers = new Peers(cfg, log, () => {});
    try {
      await peers.poll();
      let c = peers.list()[0]!;
      assert.equal(c.online, true);
      assert.equal(c.feed?.tasks.length, 1);
      assert.equal(c.feedStale, undefined);

      feedOk = false;
      await peers.poll();
      c = peers.list()[0]!;
      assert.equal(c.online, true, 'the summary still answers');
      assert.equal(c.feed?.tasks[0]?.id, 'p1', 'the last list is kept');
      assert.equal(c.feedStale, true);

      feedOk = true;
      await peers.poll();
      assert.equal(peers.list()[0]!.feedStale, undefined);
    } finally {
      peers.stop();
    }
  });
});
