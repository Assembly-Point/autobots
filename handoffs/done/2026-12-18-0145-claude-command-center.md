---
status: done
---
# Command center CLI: status, watch, queue, insights, escalate, ops MCP

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 01:41
- **Finished at:** 2026-12-18 02:40

## Asked
A personal command center to manage tasks, agents, builds and the orchestrator: detect stalled agents, unfinished
tasks and failed builds, know if the orchestrator is alive, keep a persistent queue, find recurring inefficiencies,
escalate to a better model, and give agents MCP tools for it. Reading: a terminal + MCP layer over the running server,
real and testable, in small PRs (this is the first).

## Plan
- [x] `src/watchdog.ts`: pure rules for what is wrong now (down, stuck loop, stalled attempt, no engine, CI, deploy, blocked, waiting)
- [x] `src/insights.ts`: engine records, recurring failures, churn, vague tasks, slow stages, escalation by delivery record
- [x] `src/commandcenter.ts`: live snapshot from /api/state, read-only fallback to state.json, formatting
- [x] `src/opstools.ts` + `src/cc-cli.ts`: CLI commands and `ops-mcp`
- [x] tests: test/watchdog, insights, commandcenter (+ test/cc-fixtures.ts)
- [x] docs/command-center.md, CLI table, index, changelog line

## Decisions
- New commands live in `src/cc-cli.ts`, not cli.ts (already past 400 lines); cli.ts only falls through to it.
- "Better engine" = best delivery rate on this computer (3+ finished attempts), never a fixed model ranking.
- Stalled = no new stage for 20 min or 3x that stage's average here, whichever is longer, so slow engines are not flagged.
- Engines that are simply not installed are not reported (doctor does that); only temporary holds are.
- The queue is already persistent (state.json); `queue` shows it in the scheduler's own order instead of adding a second store.

## Files touched
- `src/watchdog.ts`, `src/insights.ts`, `src/commandcenter.ts`, `src/opstools.ts`, `src/cc-cli.ts`, `src/cli.ts`
- `test/watchdog.test.ts`, `test/insights.test.ts`, `test/commandcenter.test.ts`, `test/cc-fixtures.ts`
- `docs/command-center.md`, `docs/cli-and-api.md`, `docs/README.md`, `docs/fr/README.md`, `CHANGELOG.md`

## Changelog line
New command center in the terminal: `autobots status` ... (see CHANGELOG.md 2026-12-18).

## Retro
- **Duration:** about 60 minutes.
- **Verified how:** unit tests (26), typecheck, lint; a sandbox server on port 4791 with a throwaway repo: status down (exit 2) and up, add, queue, insights, pause, resume, ops-mcp tools/list and tools/call.
- **Wasted time on:** other: `concurrency: 0` in config.json is not honoured (minimum 1), so the sandbox ran two api attempts; pause first instead.
- **Faster next time:** start sandbox servers with `"paused": true` in state.json.
- **Perfect?** no: findings are not kept over time yet (a "new since yesterday" view), and there is no sandboxed self-test command.
- **Follow-up:** next PRs: `autobots selftest` (boot a throwaway instance and check every route), and an insights history file.
