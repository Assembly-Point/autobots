# Iteration 3 (2026-12-18, ~02:30 to 03:10 Québec time)

1. **Inspected:** returning-user journey (Home after a night away), task panel actions, Settings navigation, Projects table, SSE traffic.
2. **Discovered:** nothing on Home says what changed while you were away; drawer Cancel skipped the Undo path; Projects placeholder cropped; attention dot invisible to screen readers.
3. **Changed:** see CHANGELOG.md, iteration 3. New module `ui/lib/away.js`.
4. **Why:** Alex is that returning user tonight; undo over confirm is a design-system rule; text must wrap, not crop; accessibility.
5. **Files:** `ui/lib/away.js` (new), `ui/views/home.js`, `ui/shell/boot.js`, `ui/panels/drawer.js`, `ui/views/settings-frame.js`, `ui/views/projects/table.js`, `ui/app.css`, `ui/lib/i18n/{fr,es}.js`, `test/away.test.ts` (new).
6. **Tests:** away 3/3, lint, typecheck, Playwright QA (2 scripts).
7. **Verification:** screenshots desktop, phone, French.
8. **vs baseline:** cropped text hits on Projects: 1 → 0.
9. **Regressions:** none found. Deferred the SSE change after measuring that machine stats change every beat.
10. **Remaining:** BACKLOG.md "Open".
11. **Next:** Ideas "Start this", saved prompts in New task, phone tab bar Tasks entry, Carte empty state, engine error summary keeps the task title.
