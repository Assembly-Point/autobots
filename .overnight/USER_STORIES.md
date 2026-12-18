# User stories

## Iteration 1 (Haiku journey agent, checked by the orchestrator)
1. **First run, keys saved but broken.** Setup says "add an API key" although keys exist and fail. Expect: name the failing provider.
2. **Returning after a night.** Home shows "N delivered today" (rolling 24 h), not what changed since the last visit.
3. **Phone in bed.** Tasks is not in the tab bar; a blocked task takes several taps to reach.
4. **30 repos.** New task's project select has no filter and is not ordered by recent use.
5. **Blocked task.** Retry is primary, Cancel is in a menu in the drawer.
6. **Undo a cancel.** Only queued-row cancels offer Undo; drawer cancels never do.
7. **No API keys.** Home prints raw runner reasons ("HTTP 429 quota_exceeded…") with no link to the fix.
8. **Empty input.** Send with an empty command box does nothing and says nothing.
