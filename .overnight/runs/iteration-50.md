# Iteration 50

1. Inspected: Home, Tasks, task panel, row actions, bulk actions (Haiku auditor, 8 findings, all confirmed in code).
2. Found: Retry offered where the server refuses it (gone project) in the panel, row menu and bulk bar; silent panel close on prune; no length limit on retry with a new request.
3. Changed: 5 fixes, see handoff `2026-12-18-1320-claude-overnight-50-retry-gone.md`.
4. Why: a button that always fails teaches users not to trust the buttons.
5. Files: `ui/panels/drawer.js`, `ui/components.js`, `ui/lib/popmenu.js`, `ui/views/tasks-pick.js`, `src/routes/tasks.ts`, `test/server.test.ts`.
6. Tests: server apply tests 4 pass (1 new); lint 601 files 0 errors; typecheck clean.
7. Verification: Playwright with an injected gone-project task: panel shows Cancel, no Retry; removing the task closes the panel with the toast; no page errors.
8. Versus baseline: n/a.
9. Regressions: none seen.
10. Remaining: 4 new open items (running cancel undo, select-all scope, delivered definitions, log dialog polling).
11. Next: the log dialog polling and the delivered definitions.
