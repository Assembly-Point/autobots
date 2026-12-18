---
status: done
---
# Overnight loop, iteration 43: command box and Go to

- **Agent:** claude (Opus 5.5), audit by a Haiku subagent
- **Asked at:** 2026-12-18 09:55
- **Finished at:** 2026-12-18 10:20

## Asked
Fifteenth audit round: the Home command box and the Go to palette, for a keyboard-only user.

## Plan
- [x] The "Queued" notice names the project (a project named in the text wins over the one picked, so a wrong guess must show)
- [x] When no model is connected or its answer is unusable, the notice says the task was queued as written (test)
- [x] Intake has the same 20,000 character cap as a task, with a plain message (test)
- [x] Enter while an input method is composing never sends (command box, answers, palette)
- [x] Go to: "View" and "Task" translated; "12 of 130 · Keep typing to narrow it." when results are cut
- [x] Playwright in English and French with intercepted requests

## Decisions
- A confirm step before queueing a guessed project was not added: naming the project in the notice with Open is enough to catch a wrong guess, and a confirm would slow every send.

## Files touched
`src/brain.ts`, `src/routes/tasks.ts`, `test/reply.test.ts`, `test/server.test.ts`, `ui/shell/command.js`, `ui/shell/palette.js`, fr/es catalogs, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
The command box says where it queued and whether it could prepare the request; Go to says when there are more results.

## Retro
- Duration: 25 min. Verified how: unit and route tests, Playwright in two languages. IME composition not testable headless (code path only).
- Perfect? yes.
