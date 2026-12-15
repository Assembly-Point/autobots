import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decide, overReason, parseGpuApps, parseProcesses, pickVictim, type GuardState } from '../src/guard.ts';
import { DEFAULT_LOCAL } from '../src/providers/localgate.ts';

const fresh = (): GuardState => ({ since: null, unloaded: false, lastKill: 0 });

describe('guard decide', () => {
  it('waits, asks politely, then kills once, then rests', () => {
    const s = fresh();
    const l = { killAfterSeconds: 20 };
    assert.equal(decide(true, s, l, 100_000), 'wait');
    assert.equal(decide(true, s, l, 106_000), 'unload');
    s.unloaded = true;
    assert.equal(decide(true, s, l, 110_000), 'wait');
    assert.equal(decide(true, s, l, 121_000), 'kill');
    s.lastKill = 121_000;
    assert.equal(decide(true, s, l, 150_000), 'wait');
  });
  it('forgets a short spike', () => {
    const s = fresh();
    decide(true, s, { killAfterSeconds: 20 }, 1000);
    assert.equal(decide(false, s, { killAfterSeconds: 20 }, 2000), 'ok');
    assert.equal(s.since, null);
  });
});

describe('guard readings', () => {
  it('names what is over', () => {
    assert.equal(overReason({ ramPercent: 50, vramPercent: 99 }, DEFAULT_LOCAL), 'video memory 99%');
    assert.equal(overReason({ ramPercent: 50, vramPercent: null }, DEFAULT_LOCAL), '');
  });
  it('kills only model servers, the one on the card first', () => {
    const procs = parseProcesses('"chrome.exe","10","Console","1","900,000 K"\n"ollama.exe","20","Console","1","300,000 K"\n"LM Studio.exe","30","Console","1","200,000 K"\n', 'win32');
    assert.equal(procs.length, 3);
    assert.equal(pickVictim(procs, new Map([[30, 7000]]))?.pid, 30);
    assert.equal(pickVictim(procs, new Map())?.pid, 20);
    assert.equal(pickVictim(procs.filter((p) => p.name === 'chrome.exe'), new Map([[10, 9000]])), null);
  });
  it('kills a listed extra program only when asked', () => {
    const procs = [{ pid: 1, name: 'python.exe', memMb: 5000 }];
    assert.equal(pickVictim(procs, new Map()), null);
    assert.equal(pickVictim(procs, new Map(), ['Python.exe'])?.pid, 1);
  });
  it('reads video memory per process and linux ps', () => {
    assert.deepEqual([...parseGpuApps('30, 7000\n40, [N/A]\n')], [[30, 7000], [40, 0]]);
    assert.deepEqual(parseProcesses('  55 204800 llama-server\n', 'linux'), [{ pid: 55, memMb: 200, name: 'llama-server' }]);
  });
});
