# Iteration 5 (2026-12-18, ~03:50 to 04:20 Québec time)

1. **Inspected:** keyboard flow through the task panel, Ask AI on a blocked task with no working provider, Providers on phone, peer task actions, engine error text.
2. **Discovered:** focus stayed behind the panel; failed explanations left only an error; Providers put 17 add chips above everything even with a working provider; a refused peer action left its button disabled.
3. **Changed:** see CHANGELOG.md, iteration 5.
4. **Why:** keyboard users, a useful answer when the AI is down, essential options first, no dead buttons.
5. **Files:** `ui/panels/drawer.js`, `ui/index.html`, `ui/app.css`, `ui/panels/task-chat.js`, `ui/panels/ask.js`, `ui/views/providers.js`, `ui/views/peer-tasks.js`, `src/attempt.ts`, `ui/lib/i18n/{fr,es}.js`.
6. **Tests:** lint, typecheck, attempt/needs/i18n tests, Playwright qa6 and qa7.
7. **Verification:** as above; Providers working-provider order not seen (no working provider in the sandbox).
8. **vs baseline:** focus inside the panel after opening it by keyboard: no → yes.
9. **Regressions:** caught one before commit: putting Connected first would have buried the add chips for new users, because the local servers always count as connected. Now conditioned on a working provider.
10. **Remaining:** global delivery mode UI; French concatenations in a few tooltips.
11. **Next:** third audit round (performance under many tasks, mobile flows, error recovery).
