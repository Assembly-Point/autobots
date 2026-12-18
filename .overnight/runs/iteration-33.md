# Iteration 33: what the night left behind (2026-12-18, 05:42-05:55 Québec time)

1. **Inspected:** the three findings left from iteration 32 (Home count, Activity windows, Retry all toast).
2. **Discovered:** while checking Activity, a bigger one: `Log` writes every event to `events.jsonl` but starts with an empty ring, so any restart (an update, a reboot during the night) empties Activity, exactly when someone wants to read what happened.
3. **Changed:** `src/store.ts` `lastEvents()` reads the end of `events.jsonl` (256 KB at most, torn lines skipped) into the ring at start. Home: "N delivered in 24h" opens the last 24 hours. Activity: "the latest N events" beside the chips. Retry all / Cancel: names the task instead of its id.
4. **Why:** the morning-after story: what happened overnight must still be there after a restart, and numbers must match the list they open.
5. **Files:** `src/store.ts`, `test/log-restore.test.ts`, `ui/views/home.js`, `ui/views/activity.js`, i18n.
6. **Tests:** log-restore 2/2 (restart keeps events; newest kept, torn line skipped, no file); lint, typecheck, full suite 921 (920 pass, 1 todo, 0 fail).
7. **Verified:** restarted the sandbox runner: `/api/state` activity had 120 events right after start (before the fix a fresh start has only the events since). Playwright 390 px: Activity shows "the latest 120 events"; Home "3 delivered in 24h" opens `#tasks?f=done&since=…` with the since bar.
8. **Against baseline:** 4 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** fresh audit round.
11. **Next:** merge #119 and this PR; next audit on Ideas and Branches (least visited lately).
