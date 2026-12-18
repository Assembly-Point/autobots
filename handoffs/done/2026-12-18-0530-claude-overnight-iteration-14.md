---
status: done
---
# Overnight loop, iteration 14: double actions and stale clicks

- **Agent:** claude (Opus 5.5), Haiku auditor
- **Asked at:** 2026-12-18 05:30
- **Finished at:** 2026-12-18 06:10

## Asked
Seventh audit round (error recovery) and its top fixes.

## Plan
- [x] Top box and questions form: one send at a time
- [x] Busy state on task panel actions; server refuses a second Open pull request
- [x] 409 for approve/cancel that do not apply, with a test
- [x] "Sign in again" on the lost-connection screen
- [x] Playwright with intercepted requests

## Decisions
- No client-side request timeout: the server may still finish the work, and a retry would duplicate it.

## Files touched
ui/shell/command.js, ui/panels/drawer.js, ui/views/task-diff.js, ui/dialogs/lost.js, src/routes/tasks.ts, test/server.test.ts, .overnight/*

## Changelog line
No double queueing from Enter, busy task buttons, honest approve/cancel, Sign in again.

## Retro
- Duration: 40 min
- Verified how: server test, Playwright with routes delayed or answering 401.
- Wasted time on: nothing notable.
- Faster next time: same.
- Perfect? yes
- Follow-up: none
