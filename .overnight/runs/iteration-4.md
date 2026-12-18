# Iteration 4 (2026-12-18, ~03:10 to 03:50 Québec time)

1. **Inspected:** second audit round with 2 Haiku agents: secondary pages (Ideas, Branches, Activity, Ask AI, Providers, Computers, Setup, task dialog and panel) and 6 new personas (review before merge, two computers, pause one project, Ask AI on a failure, French only, keyboard only).
2. **Discovered:** ~20 findings; 7 fixed here, 8 queued in BACKLOG.md.
3. **Changed:** see CHANGELOG.md, iteration 4. New helper `pressable()` in `ui/lib/dom.js`.
4. **Why:** misleading Setup state, merged work not reviewable, wrong scout status, no undo, stale data shown as live, keyboard users blocked, French leaks.
5. **Files:** `src/taskdiff.ts`, `test/taskdiff.test.ts`, `ui/shell/nav.js`, `ui/views/{setup,ideas,branches,activity,computers,home}.js`, `ui/panels/ask.js`, `ui/lib/dom.js`, `ui/lib/prefs.js`, `ui/lib/i18n/{fr,es}.js`.
6. **Tests:** taskdiff 9/9, i18n 9/9, lint, typecheck, Playwright `qa5.mjs`.
7. **Verification:** screenshots desktop and phone.
8. **vs baseline:** keyboard-reachable clickable rows on Activity: 0 → 12 in the sandbox.
9. **Regressions:** none found.
10. **Remaining:** BACKLOG.md "Iteration 4" open items.
11. **Next:** task panel focus, one-click pause project, Ask AI fallback, peer button re-enable, Providers phone order.
