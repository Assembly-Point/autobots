# Iteration 14: pressing twice, stale clicks, expired sign-in (2026-12-18, 05:30-06:10 Québec time)

1. **Inspected:** error recovery and double actions (Haiku auditor; each finding checked in code).
2. **Discovered:** the top box's Enter skipped the disabled button and could queue twice; task panel actions had no busy state; approve/cancel on a stale button said "Approved"/"Cancelled" for nothing; an expired sign-in left the lost-connection screen retrying forever with no way to sign in.
3. **Changed:** in-flight guards in the top box and its questions form; `busy()` on Approve, Retry, Merge, Deploy, Open pull request; server 409 for approve/cancel that do not apply and for a second Open pull request; "Sign in again" on the lost screen.
4. **Why:** duplicate tasks waste agent runs; a false success is worse than an error.
5. **Files:** `ui/shell/command.js`, `ui/panels/drawer.js`, `ui/views/task-diff.js`, `ui/dialogs/lost.js`, `src/routes/tasks.ts`, `test/server.test.ts`.
6. **Tests:** server 56/56, lint, typecheck; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** 4 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** silent merge exceptions, long-request feedback, probe ids, server error classification.
11. **Next:** silent merge exceptions, then a fresh look at Activity and Branches.
