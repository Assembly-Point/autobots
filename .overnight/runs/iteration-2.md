# Iteration 2 (2026-12-18, ~02:00 to 02:30 Québec time)

1. **Inspected:** Home, Agents, Project pages with blocked and queued tasks; command box and New task dialog; `POST /api/tasks`.
2. **Discovered:** each queued row repeated a 300-character engine list; Agents card contradicted itself; empty submits gave no feedback; New task lost text on Esc; API errors all had code `error`, and any engine name was accepted.
3. **Changed:** see CHANGELOG.md, iteration 2.
4. **Why:** noise on the most-viewed page, wrong status text, silent failures, lost work.
5. **Files:** `ui/components.js`, `ui/views/home.js`, `ui/views/team.js`, `ui/shell/command.js`, `ui/dialogs/new-task.js`, `ui/lib/i18n/{fr,es}.js`, `src/routes/tasks.ts`, `test/server.test.ts`.
6. **Tests:** `test/server.test.ts` 55/55, lint, typecheck, Playwright QA 5/5.
7. **Verification:** screenshots on desktop and phone.
8. **vs baseline:** Home "Up next" with 4 queued tasks: ~4 lines of engine text per row → 1 short line. Unknown-engine tasks queued: possible → refused.
9. **Regressions:** one of my own changes ("Idle." without "above" on the project page) was based on a false finding and was reverted before commit.
10. **Remaining:** BACKLOG.md "Open".
11. **Next:** drawer Cancel with Undo, blocked-task Cancel visibility, SSE heartbeat payload, attention dot accessible name, Projects filter placeholder.
