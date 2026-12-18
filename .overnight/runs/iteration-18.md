# Iteration 18: phone Projects, task details in the link, Request log keyboard (2026-12-18, 03:35-03:45 Québec time)

1. **Inspected:** Projects on a phone, the task-detail dialog, the Request log table by keyboard.
2. **Discovered:** two "Projects" headings on a phone; the detail dialog left the address on the list; closing it when opened from the "Open the log" menu threw a TypeError (no row to refocus); request rows could only be opened with a mouse.
3. **Changed:** phone-only heading "Git status and bulk actions"; `setDetailUrl` in `ui/panels/drawer.js` keeps the open dialog's task in the address (replace, not push); `row?.isConnected`; request rows get tabindex, aria-expanded, Enter/Space; `data-refocus` keeps focus on any control across a rebuild.
4. **Why:** every open item belongs in the URL (AGENTS.md section 11); keyboard users could not read a failed request's error.
5. **Files:** `ui/views/projects/table.js`, `ui/app.css`, `ui/dialogs/task-detail.js`, `ui/panels/drawer.js`, `ui/views/requests.js`, `ui/shell/render.js`, i18n.
6. **Tests:** lint, typecheck, full suite 909 (908 pass, 1 todo, 0 fail).
7. **Verified:** Playwright: dialog URL `#tasks/<id>?f=done` while open and back to `#tasks?f=done` on close, no page error when opened without a row, reload opens the task panel; request row Enter opens with focus kept, Space closes; phone and desktop Projects screenshots.
8. **Against baseline:** 4 more issues closed (one a crash).
9. **Regressions:** none seen.
10. **Remaining:** engine attempt rows and usage chart keyboard access.
11. **Next:** those, then a fresh audit round (Carte, Team, Ask AI).
