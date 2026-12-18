import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// A plain string import would need a .d.ts for the ui module; this is how the other ui tests load theirs.
const { revertPrompt } = await import('../ui/lib/' + 'revert.js');

describe('undo a merged task', () => {
  it('names the task, the short commit and the branch it landed on', () => {
    const p = revertPrompt({ id: 't9', title: 'Add dark mode', merged: { commit: '0123456789abcdef0123', branch: 'main' } });
    assert.match(p, /"Add dark mode" \(task t9\)/);
    assert.match(p, /merged into main as commit 0123456789ab\./);
    assert.doesNotMatch(p, /0123456789abc/);
  });
  it('still reads when the branch is unknown', () => {
    assert.match(revertPrompt({ id: 't1', title: 'X', merged: { commit: 'abc' } }), /merged into the default branch as commit abc\./);
  });
});
