---
status: done
completed: 2026-12-18T06:45:06Z
---

# Personal command center: liveness and stall monitor (phase 1)

- **Agent:** claude (Haiku 5.5)
- **Asked:** Alex, away overnight: "build a personal command center (CLI)... monitor if the orchestrator is alive, detect stalled agents and unfinished tasks, persistent queue". Auto-approved; merge when CI is green.

## Plan
- [x] Survey: autobots already is the agent runner (state.json queue survives restarts, `attempt` phases, `ops` activity, `/api/health`).
- [x] `src/monitor.ts`: heartbeat file, liveness, stalled tasks, queue summary (pure + fs helpers)
- [x] Runner writes the heartbeat once a minute from `tickIn`
- [x] CLI `autobots monitor` (reads data files, works with the server down)
- [x] `test/monitor.test.ts`
- [x] Changelog line, typecheck, tests

## Changelog line
`autobots monitor`: liveness, queue and stalled tasks (CHANGELOG.md, 2026-12-18).

## Retro
- Verified: typecheck, lint, full `npm test` (864 pass), `monitor` on an empty data folder.
- Not run: a live runner ticking, so the heartbeat write is checked by reading the code only.
- Follow-up: phases 2 to 4 (CI and deploy watch, escalation, memory, review) are not started.

## Decisions
- Extend autobots instead of a new repo: it already holds the queue, runner, engines and deploy/CI tracking.
- The monitor reads `data/state.json` and `data/heartbeat.json` directly, so it reports a dead orchestrator instead of failing on HTTP.
- No model calls in monitoring.

## Files touched
- src/monitor.ts (new), test/monitor.test.ts (new)
- src/runner.ts (heartbeat in tickIn), src/cli.ts (`monitor` command), CHANGELOG.md
