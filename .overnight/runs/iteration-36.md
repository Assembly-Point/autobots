# Iteration 36

1. **Inspected:** the return after 9 days away: Home, the welcome-back card, task rows, pruning in `src/store.ts`, time formats. Story by a Haiku agent, each finding checked in the code.
2. **Discovered:** failed merges could be pruned as history; the welcome card counted them as delivered; durations had no day unit; the card broke on a phone with three chips.
3. **Changed:** all four.
4. **Why:** the person who was away loses the one item that still needs them, or misreads what landed.
5. **Files:** `src/store.ts`, `ui/lib/away.js`, `ui/lib/format.js`, `ui/views/home.js`, `ui/app.css`, fr/es catalogs, two tests.
6. **Tests:** full suite 926 (925 pass, 1 todo, 0 fail), lint 573 files 0 errors, typecheck clean.
7. **Verification:** Playwright with injected tasks (10 days away): card reads "1 delivered | 1 waiting for you | 1 could not merge", running row "attempt 1 · 9d 2h", French "9 j 2 h"; phone screenshot checked after the wrap fix.
8. **Compared to baseline:** 855 tests at the start, 926 now.
9. **Regressions:** none seen.
10. **Remaining:** stale task flag from watchdog findings; caps on Home attention lists; approve step for ideas (Alex's call).
11. **Next:** surface the watchdog's stalled and long-queued findings on rows.
