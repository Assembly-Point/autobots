import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ensureLmStudio } from '../src/providers/lmstudio.ts';

const url = 'http://127.0.0.1:1234/v1';
const gb = 1_073_741_824;

function fake(loaded: string[], up = true) {
  const calls: string[] = [];
  const exec = async (_: string, args: string[]) => {
    calls.push(args.join(' '));
    const data = args[0] === 'ps' ? loaded.map((identifier) => ({ identifier })) : [{ modelKey: 'small', sizeBytes: 4 * gb }, { modelKey: 'huge', sizeBytes: 30 * gb }];
    return { code: 0, stdout: JSON.stringify(data), out: '' };
  };
  const fetch_ = (async () => (up ? new Response('{}') : Promise.reject(new Error('refused')))) as typeof fetch;
  return { calls, deps: { exec, fetch: fetch_, lmsPath: 'lms' } };
}

describe('autobots runs LM Studio for its callers', () => {
  it('starts a stopped server, then swaps the loaded model for the wanted one', async () => {
    const f = fake(['other'], false);
    await ensureLmStudio(url, 'small', { maxModelGb: 8 }, f.deps);
    assert.equal(f.calls[0], 'server start');
    assert.ok(f.calls.indexOf('unload --all') < f.calls.findIndex((c) => c.startsWith('load small ')));
  });
  it('refuses a model over the size cap without loading it', async () => {
    const f = fake([]);
    await assert.rejects(ensureLmStudio(url, 'huge', { maxModelGb: 8 }, f.deps), /limit/);
    assert.equal(f.calls.some((c) => c.startsWith('load')), false);
  });
  it('leaves other servers and an already loaded model alone', async () => {
    const f = fake(['small']);
    await ensureLmStudio('http://127.0.0.1:11434/v1', 'small', { maxModelGb: 8 }, f.deps);
    assert.deepEqual(f.calls, []);
    await ensureLmStudio(url, 'small', { maxModelGb: 8 }, f.deps);
    assert.deepEqual(f.calls, ['ps --json']);
  });
});
