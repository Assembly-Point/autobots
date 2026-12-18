---
status: done
---
# Agent command center: persistent queue, liveness and build health

- **Agent:** claude (Haiku 5.5), overnight thread for Alex
- **Asked:** 2026-12-18 06:39 UTC, "build a command center CLI to monitor tasks, agents, builds, orchestrator liveness, stalled agents, failed builds, and a persistent execution queue". Alex is away overnight; quality over volume.
- **Reading taken:** a small, tested core first (queue, liveness, builds, status, CLI). MCP tools and orchestrator wiring come later.

## Plan
- [x] Persistent execution queue with leases, heartbeats, retries, reclaim of stalled jobs
- [x] Orchestrator heartbeat, stalled-job and waiting-job detection, failing-build detection
- [x] Named builds (typecheck, lint, test) recorded to history
- [x] `npm run command -- help` CLI, one status report with `--check` for cron
- [x] Tests for queue, liveness, builds and the CLI (30 tests)
- [x] Typecheck and lint pass; one real `build lint` and a full status walk-through run
- [ ] changelog line: none, not user-visible in the product app
- [x] Handoff and open follow-ups filed

## Decisions
- Storage is one JSON file (`data/command/queue.json`) plus `orchestrator.json` and `builds.jsonl`, all overridable with `AUTOBOTS_COMMAND_DIR`. A damaged queue file is refused, never overwritten.
- A stalled job is a running job whose lease passed without a heartbeat. The next claim or `queue reclaim` requeues it, or fails it once its attempts are used up.
- Orchestrator states: alive (fresh beat), stale (old beat, process still there), dead (old beat, no process), missing.
- Build health counts failures in a row, so one flaky run and a broken streak look different.
- Not wired into `src/runner.ts` yet: the runner does not call `beat` or the queue. That is a deliberate step for later, so the existing runner stays untouched.

## Files touched
- `src/command.ts`, `src/command/{cli,queue,liveness,builds,status}.ts`
- `test/command-{queue,liveness,cli}.test.ts`
- `package.json` (script `command`)
- `handoffs/OPEN.md`, `handoffs/MEMORY.md`

## Changelog line
none: not user-visible in the product app.

## Retro
- **Duration:** about 25 minutes.
- **Verified how:** tests (30 pass in `test/command-*.test.ts`), `npm run typecheck`, `npm run lint`, and a terminal run of the CLI in a temp folder: beat, add, claim, a 65-second wait that showed the stalled job, reclaim, a real `build lint` that passed, and a healthy final status.
- **Wasted time on:** "strip-only" TypeScript rejects constructor parameter properties; fixed by hand.
- **Faster next time:** write explicit class fields from the start.
- **Perfect?** no. The queue has no cross-process lock, so two CLI calls writing at the same instant can lose an update. The runner is not wired to it yet. No MCP tools yet.
- **Follow-up:** see `handoffs/OPEN.md`, 2026-12-18 command center lines.
