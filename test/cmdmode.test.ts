import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { detectMode } = await import('../ui/lib/' + 'cmdmode.js');

describe('command box: question or work', () => {
  it('sends questions to Ask AI', () => {
    for (const t of ['How does the runner pick a task?', 'why is CI red', 'In vvd, what does the share button do?', 'Is the login page tested?', 'Explain the queue'])
      assert.equal(detectMode(t), 'ask', t);
  });

  it('keeps polite requests for a change as work, even with a question mark', () => {
    for (const t of ['Can you add a dark mode?', 'Could you please fix the login redirect?', 'would you rename the export button', 'Please update the README', 'In vvd, can you add a Share button?'])
      assert.equal(detectMode(t), 'work', t);
  });

  it('keeps plain instructions as work', () => {
    for (const t of ['Add a Share button to vvd', 'Fix the flaky test', '']) assert.equal(detectMode(t), 'work', t);
  });
});
