---
status: done
---
# Command center: queue lock, MCP tools, runner heartbeat

- **Agent:** claude (Haiku 5.5), overnight thread for Alex
- **Asked:** the coordinator's follow-up: add the queue lock, wire the runner to heartbeats, add MCP tools, keep PRs small.
- **Reading taken:** lock and MCP tools in full. The runner gets its heartbeat only. Jobs are not dispatched from the queue to the engines: that changes live behaviour and needs Alex's decision.

## Plan
- [x] Lock file around every queue change, re-read under the lock (lost updates fixed)
- [x] MCP tools `command_status`, `queue_*`, `build_run`, `builds_recent` (`npm run command -- mcp`)
- [x] Runner writes `command/orchestrator.json` every 30 seconds
- [x] Tests: lock, two writers, tools, folder from AUTOBOTS_HOME
- [x] Full suite 897 tests, 896 pass, 0 fail, 1 todo; typecheck and lint pass
- [x] Live check: ran the runner for 25 seconds with a temp home, `status` said alive
- [ ] changelog: none, not user-visible

## Decisions
- The lock keeps real time even when tests use a fake clock.
- A lock with no readable owner is broken only after the stale limit, so a writer that is mid-write is never broken.
- MCP tools run the CLI's own commands, so the CLI and the tools cannot drift.

## Files touched
- `src/command/lock.ts`, `src/command/queue.ts`, `src/command/tools.ts`, `src/command/cli.ts`, `src/command.ts`
- `src/runner.ts` (beat only)
- `test/command-lock.test.ts`, `test/command-tools.test.ts`, `test/command-cli.test.ts`

## Changelog line
none: not user-visible in the product app.

## Retro
- **Duration:** about 30 minutes.
- **Verified how:** tests (42 command tests, full suite 896 of 897 pass, 0 fail, 1 todo), typecheck, lint, MCP smoke test over stdio, live runner beat.
- **Wasted time on:** nothing.
- **Faster next time:** nothing material.
- **Perfect?** no. The runner does not dispatch queued jobs, and the MCP tools have no tests over the real stdio transport (only a manual smoke run).
- **Follow-up:** see `handoffs/OPEN.md`, command center lines.
