# Iteration 52

1. Inspected: bulk selection on a Tasks list longer than the 100 rows it shows.
2. Found: Select all covered the rows on screen only and said "100 of 100".
3. Changed: count against every matching task, "Select all N" once the screen is ticked, actions on the whole selection.
4. Why: a user clearing 150 blocked tasks did it in two passes without knowing.
5. Files: `ui/views/tasks-pick.js`, `ui/views/tasks.js`, `ui/app.css`, catalogs.
6. Tests: lint, typecheck.
7. Verification: Playwright with 150 injected tasks: "100 of 150 selected", link, "Retry 150", no page errors; screenshot.
8. Versus baseline: n/a.
9. Regressions: none seen.
10. Remaining: running-task cancel undo (medium), Ideas score sort beyond 40 (low), offline peers (medium).
11. Next: Undo for cancelling a running task.
