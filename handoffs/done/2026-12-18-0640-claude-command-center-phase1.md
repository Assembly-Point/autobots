---
status: done
owner: claude
---
# Command center phase 1: liveness and stalled tasks

- **Agent:** claude (Haiku 5.5)
- **Asked at:** 2026-12-18 06:40 (UTC, from the APDS project thread)
- **Finished at:** (fill in when done)

## Asked
Alex asked for a personal command center CLI that monitors agents, tasks, builds and the orchestrator. The coordinator asked to extend the existing engine instead of starting a second one, and to ship it as phases, one PR per phase. Reading taken: phase 1 only, inside autobots (the existing runner, CLI and state store already cover most of the queue and CI work).

## Plan
- [x] Read autobots (runner, CLI, store, triage, handoffs, CI status)
- [x] Write the phase design into the PR description
- [x] `src/command-center.ts`: liveness verdict, stalled running tasks, status text (pure)
- [x] `autobots status` in `src/cli.ts`, with a HELP line
- [x] `test/command-center.test.ts` for the pure functions
- [x] changelog line in `CHANGELOG.md`
- [x] typecheck and the new test file pass; push; PR; CI green; merge

## Decisions
- Extend autobots, not a new repo: it already has the persistent queue (`state.json`), the 24/7 runner, CI and deploy watching, triage and engine holds. Phase 1 adds only what is missing.
- Stalled = a `running` task whose `updated` timestamp is older than 30 min. Flag only, never cancel: a task waiting on a rate limit or a deploy can look idle and is still legitimate.
- Liveness is read from the running server's summary (`tickAt`), so the CLI reports it without touching the runner.
- Model escalation, code review and self-test are later phases (see PR description).

## Files touched
- `src/command-center.ts` (new), `test/command-center.test.ts` (new)
- `src/cli.ts` (the `status` command and its HELP line)
- `CHANGELOG.md`

## Changelog line
`autobots status` shows whether the orchestrator is alive, the queue counts, and any running task that has not moved for 30 minutes; it exits with 1 when the orchestrator is down or stale.

## Retro
- **Duration:** about 25 minutes of work (estimate from the timestamps of the handoff and the edits).
- **Verified how:** tests (`test/command-center.test.ts`, 12 pass); `npm run typecheck` passes; `npm run lint` passes; live run: started `node src/cli.ts up`, ran `status` (alive, exit 0), stopped the server. Not run: the full `npm test` suite (about 94 files) and the stalled-task path against a live stalled task.
- **Wasted time on:** missing `node_modules` (typecheck failed until `npm ci`).
- **Faster next time:** run `npm ci` before the first typecheck.
- **Perfect?** no. Stall detection flags only: a task waiting on a rate limit is shown as stalled too. Follow-up: the full `npm test` run before merge, and a stalled-task check against real state.
