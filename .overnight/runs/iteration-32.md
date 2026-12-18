# Iteration 32: the morning after (2026-12-18, 05:25-05:40 Québec time)

1. **Inspected:** story round by a Haiku auditor: Mathieu left autobots on 8 projects overnight (3 failures, 2 approvals, 12 delivered) and triages on his phone. 8 findings, each checked in the code.
2. **Discovered:** the task dialog gave no reason; a failed merge stayed "delivered" and never reached Home's attention; blocked reasons clamped to 2 lines on a phone; "not signed in" got generic advice; timeout advice named an action the UI does not have.
3. **Changed:** see BACKLOG iteration 32. New `mergeFailed()` in `ui/state.js` is the one test used by rows, the panel, the dialog, Home and the tab badge.
4. **Why:** the night's failures are the first thing a returning user needs, with what to do next, on a phone.
5. **Files:** `src/needs.ts`, `test/needs.test.ts`, `ui/state.js`, `ui/components.js`, `ui/panels/drawer.js`, `ui/dialogs/task-detail.js`, `ui/views/home.js`, `ui/shell/render.js`, `ui/app.css`, i18n.
6. **Tests:** needs 8/8 (sign-in case new, timeout case updated); lint, typecheck, full suite 919 (918 pass, 1 todo, 0 fail).
7. **Verified:** Playwright with injected state (timeout and sign-in blocked tasks, one failed merge) at 390 and 1400 px: Home shows "Needs your attention" then "Could not merge 1" with "Merge again"; full reasons on the phone; the dialog reads "Blocked / Needs you to sign in to codex on this computer. … Then press Retry."; no page errors.
8. **Against baseline:** 5 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** three findings from this round left in the backlog (24 h wording and link, Activity windows, Retry all toast).
11. **Next:** PR, merge; then the remaining three.
