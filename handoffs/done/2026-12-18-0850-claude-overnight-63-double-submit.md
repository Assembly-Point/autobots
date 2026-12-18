---
status: done
---
# Overnight loop, iteration 63: a task or goal sent twice is made once

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:38
- **Finished at:** 2026-12-18 08:50

## Asked
Iteration 62 audit: two identical `POST /api/tasks` or `POST /api/goals` (double click, a retry after a slow answer, two tabs) made two records; two goals plan every project twice. Goal text had no length cap.

## Plan
- [x] The same task (project and description) within 10 s gives back the first one (200, `duplicate: true`); `insight:` keys keep their own dedupe
- [x] The same goal text within 10 s gives back the first goal
- [x] Goals over MAX_PROMPT: 400 `too_long`, like tasks
- [x] Tests: two concurrent identical posts make one task, a different text makes a new one, long goal refused

## Decisions
- Server-side window instead of a client key: covers every client (dashboard, CLI, two tabs) with no new field.

## Files touched
`src/routes/tasks.ts`, `test/server.test.ts`.

## Retro
- Duration: 12 min. Verified how: server and commandcenter tests (73 pass), typecheck, lint.
- Perfect? yes.
