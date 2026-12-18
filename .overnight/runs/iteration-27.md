# Iteration 27: remote tasks open where they run, stale lists say so (2026-12-18, 04:24-04:29 Québec time)

1. **Inspected:** the two medium items left from iteration 26: opening a task that runs on another computer, and `src/peers.ts` poll when the task list fails.
2. **Discovered:** a remote task could be approved or cancelled from here but never read; when a computer's summary answered and its task list did not, the old list stayed with nothing saying so.
3. **Changed:** "open on <computer>" link to `<its url>/#tasks/<id>` (that dashboard's route opens the task panel); `feedStale` on PeerInfo, set when the list fails and cleared when it answers, shown as "could not refresh this list, showing the last one".
4. **Why:** a list that is not current must say so; reading a task should not need walking to the other computer.
5. **Files:** `src/peers.ts`, `ui/views/peer-tasks.js`, `test/peers-feed.test.ts` (new), i18n.
6. **Tests:** new `peers-feed` test against a local fake computer (list kept and marked stale, then cleared); lint, typecheck, full suite 912 (911 pass, 1 todo, 0 fail).
7. **Verified:** Playwright with an injected online laptop with a stale list: header message and "open on laptop" link (screenshot reviewed).
8. **Against baseline:** 2 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** Carte keyboard, Ask AI state in the link.
11. **Next:** fresh exploration: the Projects page detail panel and bulk actions on a phone.
