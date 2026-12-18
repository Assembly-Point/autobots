---
status: done
---
# Overnight loop, iteration 58: stop planning a goal

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:25
- **Finished at:** 2026-12-18 08:45

## Asked
Iteration 54 audit: a goal plans every project in turn (a model call each) and nothing could stop it.

## Plan
- [x] `stopGoal(id)` in brain.ts aborts the planning; projects not decided yet are skipped with "planning was stopped before this project"; tasks already made stay
- [x] `POST /api/goals/:id/stop` (404 unknown, 409 not planning)
- [x] Goal card: "Stop planning" while it plans
- [x] Tests: brain (stop, nothing left planning, second stop false), server (404); Playwright: button, toast, no page errors; screenshot
- [-] Not done: a goal aimed at one project (a task already does that from the Home box)

## Files touched
`src/brain.ts`, `src/routes/tasks.ts`, `ui/components.js`, `test/reply.test.ts`, `test/server.test.ts`, fr/es catalogs.

## Retro
- Duration: 20 min. Verified how: reply/project-switches/server tests, lint, typecheck, Playwright with an injected planning goal.
- Perfect? yes.
