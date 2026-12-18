---
status: done
---
# Overnight loop, iteration 76: move a "Retrying" task to another engine

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:45
- **Finished at:** 2026-12-18 10:02

## Asked
Iteration 75 follow-up: a queued task whose engine keeps failing ("Retrying") could only be cancelled; "Retry with…" was offered for blocked or cancelled tasks only.

## Plan
- [x] `Runner.useEngine`: a queued task gets the new engine for its next turn, and its failure count on the old engine (`limitHits`) is cleared; no retry, no new attempt
- [x] `POST /api/tasks/:id/apply` with `retry_with_engine` on a queued task uses it (unknown engine stays 400)
- [x] Task panel menu offers "Retry with …" for a Retrying task; the badge goes back to "Queued" once it waits on the new engine
- [x] Server test; Playwright in the sandbox: menu item, toast "Queued on the new engine", state has the new engine, badge back to Queued
- [x] Checked "add funds to your account an…" from the journey test: old sandbox data from before the cut was raised to 400 characters; current code keeps the whole cause

## Files touched
`src/runner.ts`, `src/routes/tasks.ts`, `test/server.test.ts`, `ui/panels/drawer.js`, `ui/state.js`, fr/es catalogs, CHANGELOG.md.

## Retro
- Duration: 17 min. Verified how: server tests (apply), Playwright, lint, typecheck.
- Perfect? yes.
