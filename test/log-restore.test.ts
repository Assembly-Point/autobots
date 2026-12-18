import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Log, lastEvents } from '../src/store.ts';

test('Activity survives a restart: the log starts with the newest saved events', () => {
  const home = mkdtempSync(join(tmpdir(), 'ab-log-'));
  try {
    const first = new Log(home);
    first.add('ok', 'delivered "Add dark mode"', 't1');
    first.add('err', 'claude timed out', 't2');
    const again = new Log(home);
    assert.deepEqual(again.ring.map((a) => [a.level, a.msg, a.task]), [['ok', 'delivered "Add dark mode"', 't1'], ['err', 'claude timed out', 't2']]);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('lastEvents keeps the newest, skips torn lines, and is empty without a file', () => {
  const home = mkdtempSync(join(tmpdir(), 'ab-log-'));
  try {
    const file = join(home, 'events.jsonl');
    const lines = Array.from({ length: 10 }, (_, i) => JSON.stringify({ t: i, level: 'info', msg: `e${i}` }));
    writeFileSync(file, [...lines.slice(0, 5), '{"t": 5, "lev', ...lines.slice(6)].join('\n') + '\n');
    assert.deepEqual(lastEvents(file, 3).map((a) => a.msg), ['e7', 'e8', 'e9']);
    assert.equal(lastEvents(file, 100).length, 9);
    assert.deepEqual(lastEvents(join(home, 'none.jsonl'), 5), []);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
