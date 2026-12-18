# Iteration 6 (2026-12-18, ~04:20 to 04:50 Québec time)

1. **Inspected:** third Haiku audit: lists at scale, buttons and spinners that can get stuck, server error paths.
2. **Discovered:** 8 findings; 4 fixed, 2 rejected (one false, one not worth it), 1 queued.
3. **Changed:** see CHANGELOG.md, iteration 6.
4. **Why:** a big history made every keystroke rebuild hundreds of rows; two states could stay "Working…"/"Reading…" forever.
5. **Files:** `ui/views/tasks.js`, `ui/views/projects/bulk.js`, `ui/views/projects/table.js`, `src/routes/tasks.ts`, `ui/lib/i18n/{fr,es}.js`.
6. **Tests:** server 55/55, lint, typecheck, Playwright qa8.
7. **Verification:** 116-task sandbox.
8. **vs baseline:** rows drawn on Tasks > All with 116 tasks: 116 → 100 (and capped at 100 for 300).
9. **Regressions:** none found.
10. **Remaining:** server error classification; French tooltips built by concatenation.
11. **Next:** fourth round from a different angle (first-run onboarding end to end, mobile-only flows).
