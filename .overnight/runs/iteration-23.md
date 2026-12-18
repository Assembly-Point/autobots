# Iteration 23: "Since you last looked" opens exactly that (2026-12-18, 03:58-04:02 Québec time)

1. **Inspected:** the Home away card and the Tasks list it opens.
2. **Discovered:** "4 delivered" opened every finished task (100+), so the number and the list disagreed.
3. **Changed:** Tasks keeps a `since` limit in the link (`#tasks?f=done&since=<ms>`); the away chips pass the last-visit time; a bar says "Only what changed since you last looked (3h ago)" with Show all; tab counts follow the limit.
4. **Why:** every count should lead to the list it counts.
5. **Files:** `ui/views/tasks.js`, `ui/components.js` (showTasks), `ui/views/home.js`, `ui/lib/listurl.js`, `ui/app.css`, `test/listurl.test.ts`, i18n.
6. **Tests:** listurl 6/6 (new: since in the link; two expectations now include the cleared `since`), lint, typecheck, full suite.
7. **Verified:** Playwright with injected state and a last visit 3 h ago, 1400 and 390 px: card "4 delivered" → 4 rows, Done 4, bar shown; Show all → 100 rows and `?f=done`.
8. **Against baseline:** 1 more issue closed.
9. **Regressions:** none seen.
10. **Remaining:** Carte keyboard, Ask AI state in the link.
11. **Next:** fresh audit round (Providers setup and Subscriptions on a phone).
