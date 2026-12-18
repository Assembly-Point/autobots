# Iteration 21: coming back after a week (2026-12-18, 03:50-03:55 Québec time)

1. **Inspected:** two journeys by a Haiku story agent (Marie, back after a week; Sam, on a phone), checked in the code.
2. **Discovered:** Home called itself idle with an empty-page hint while tasks waited below; the Ideas count did not match the tab it opens; no way to Branches from Home; Retry all in a batch with a removed project produced a raw refusal naming a task id.
3. **Changed:** `statusLine` takes a blocked count; Ideas link counts Under review; Branches link; `run('retry')` skips tasks whose project is gone, with a notice.
4. **Why:** the first line on Home must agree with what is below it; a batch action should not fail on a case it can see coming.
5. **Files:** `ui/views/home.js`, i18n.
6. **Tests:** lint, typecheck, full suite 910 (909 pass, 1 todo, 0 fail).
7. **Verified:** Playwright with injected state (3 blocked, one in a missing project): "Idle: 3 tasks need you below." at 1400 and 390 px; Retry all asked for 2 tasks, sent 2 retries, and said it skipped the third.
8. **Against baseline:** 4 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** away card scope, task-detail Retry state, Done vs delivered wording.
11. **Next:** task-detail Retry state and the Done wording; refresh the overnight report.
