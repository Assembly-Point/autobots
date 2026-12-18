---
status: done
---
# Overnight loop, iteration 50: no retry the server refuses, and a panel that closes says why

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 13:05
- **Finished at:** 2026-12-18 13:25

## Asked
Fresh Haiku audit of Home, Tasks and the task panel, as a returning user, a fixer and a heavy user. Findings checked in the code.

## Plan
- [x] Task panel: Retry and Retry with another engine are not offered when the task's project is gone (the server refuses them); Cancel is the main action there
- [x] Row menu: no Retry entry for a gone project (menus now skip empty entries)
- [x] Tasks list bulk Retry skips gone-project tasks and says so, like Home
- [x] The open task panel says why it closed when its task left the history
- [x] Retry with a new request: same 20000-character limit as a new task (server test)
- [-] Not done: cancel of a running task without undo (medium, destructive path), select-all only the rows shown, delivered counts that differ across Home and the away card, the log dialog's 2 s full reload

## Files touched
`ui/panels/drawer.js`, `ui/components.js`, `ui/lib/popmenu.js`, `ui/views/tasks-pick.js`, `src/routes/tasks.ts`, `test/server.test.ts`, fr/es catalogs.

## Retro
- Duration: 20 min. Verified how: server apply tests, lint, typecheck, Playwright with an injected gone-project task (buttons, close toast, no page errors).
- Perfect? yes.
