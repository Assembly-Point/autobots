// @ts-check
// The request for a task that undoes a merged one. Pure, so it can be tested without a page.

/**
 * @param {{ id: string, title: string, merged?: { commit?: string, branch?: string } | null }} t
 * @returns {string}
 */
export function revertPrompt(t) {
  const commit = (t.merged?.commit || '').slice(0, 12);
  const branch = t.merged?.branch || 'the default branch';
  return [
    `Undo the change from the earlier task "${t.title}" (task ${t.id}), merged into ${branch} as commit ${commit}.`,
    'Look at that commit first: it may be a squash, a fast-forward or a merge commit. Revert it with git revert (with -m 1 for a merge commit) rather than editing files by hand.',
    'Keep every later change. If a later commit builds on it, revert only what is safe and say what is left.',
    'Run the project checks afterwards.',
  ].join('\n');
}
