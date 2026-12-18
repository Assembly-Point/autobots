# Iteration 15: merges that throw, Branches and Activity links (2026-12-18, 06:10-06:40 Québec time)

1. **Inspected:** the last open item of the error-recovery audit (merge exceptions), then Activity and Branches on screenshots (no agent).
2. **Discovered:** a merge that threw left the task untouched with "Merging…" as the last word; a project page's Branches link opened whichever project ran last; Branches and Activity filters were not in the URL; an automatic retry log line did not name its task.
3. **Changed:** catch in `mergeTask`; Branches follows `view.repo`; `listurl` keys for branches and activity; log line names the task.
4. **Why:** silent failures and links that open the wrong thing.
5. **Files:** `src/merge.ts`, `src/runner.ts`, `ui/views/branches.js`, `ui/views/activity.js`, `ui/lib/listurl.js`, `test/merge-fail.test.ts` (new), `test/listurl.test.ts`.
6. **Tests:** merge-fail 1/1, listurl 4/4, lint, typecheck; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** 4 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** long-request feedback, probe ids, server error classification, jargon tags, score formula on touch.
11. **Next:** write OVERNIGHT_REPORT.md with the comparison to the baseline, then keep going.
