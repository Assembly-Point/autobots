# Iteration 8: returning power user (2026-12-18, 02:40-03:10 Québec time)

1. **Inspected:** keyboard shortcuts, saved prompts, retry and re-queue, bulk actions, URL state (Haiku auditor; every finding checked against the code).
2. **Discovered:** 8 findings: double queueing, Approve all ignoring the project filter, no "ask again with a tweak", caret jump in the filter, shortcuts behind dialogs, no bulk on Tasks, saved prompts overwrite text, Tasks filters not in the URL.
3. **Changed:** the first five (see BACKLOG). The last three stay open: medium risk or larger.
4. **Why:** a duplicate task wastes an agent run; approving every project's inbox from a narrowed list is a surprise you cannot undo.
5. **Files:** `ui/dialogs/new-task.js`, `ui/panels/drawer.js`, `ui/views/tasks.js`, `ui/shell/boot.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`.
6. **Tests:** lint, typecheck, i18n; full suite before merge.
7. **Verified:** Playwright `qa12.mjs`, see QA_RESULTS.
8. **Against baseline:** 0 console errors; 5 more user issues closed.
9. **Regressions:** none seen.
10. **Remaining:** bulk select on Tasks, saved prompts, URL state, Ctrl+K hint.
11. **Next:** URL state for Tasks (rule in AGENTS.md), then the Ctrl+K hint.
