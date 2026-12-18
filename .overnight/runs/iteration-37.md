# Iteration 37

1. **Inspected:** how a running or queued task that stopped moving looks (iteration 36 story), and the watchdog (`src/watchdog.ts`), which already finds stalled and long-queued tasks but only told the CLI and the activity feed.
2. **Discovered:** a row stalled for 9 days spun and shimmered exactly like one started a minute ago.
3. **Changed:** the state frame carries `stuck` (task id to kind and duration) from the same rules; rows show "No progress for …", "Waiting for …" or "Nothing in progress" in red with a hint, and stop the spinner and shimmer.
4. **Why:** a spinner says "working"; after days that is false and hides the one task that needs a look.
5. **Files:** `src/watchdog.ts`, `src/server.ts`, `ui/components.js`, `ui/lib/format.js`, catalogs, `test/watchdog.test.ts`.
6. **Tests:** full suite 927 (926 pass, 1 todo, 0 fail), lint 575 files 0 errors, typecheck clean.
7. **Verification:** Playwright with injected state: stalled row "No progress for 9d 0h", no spinner; fresh row still spins; queued-long row "Waiting for 3d 0h"; French "Aucun progrès depuis 9 j 0 h". /api/state 7 to 8 ms (unchanged range).
8. **Compared to baseline:** 855 tests at the start, 927 now.
9. **Regressions:** none seen.
10. **Remaining:** caps on Home attention lists; approve step for ideas (Alex's call); raw git error text on Branches (low).
11. **Next:** a fresh audit of an area not yet visited (Providers and Subscriptions data honesty).
