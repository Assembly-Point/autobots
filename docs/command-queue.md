# Command queue (`npm run command`)

This is the agent queue and its health checks. For autobots' own status, queue and insights commands, see [Command center](command-center.md). The two are separate: this one has its own folder and does not touch the runner's task store. It is a set of commands for the people and agents who run autobots: a job queue that
survives restarts, liveness for the runner, health checks, a build history, and a report of recurring problems.
It is separate from the `autobots` CLI and the dashboard. Nothing in it changes what the runner does on its own.

```
npm run command -- help
```

## Storage

Everything lives in one folder: `data/command/` next to the project, or the folder given by `AUTOBOTS_HOME`
(as `AUTOBOTS_HOME/command`). `AUTOBOTS_COMMAND_DIR` overrides both.

| File | What it holds |
|---|---|
| `queue.json` | Jobs. Written only under a lock, so several processes can share it. |
| `queue.json.lock` | Present only while a change is being written. A lock with a dead owner, or older than 10 seconds, is broken. |
| `orchestrator.json` | The runner's last beat: its process id, name and time. The runner writes it every 30 seconds. |
| `builds.jsonl` | One line per build run: name, time, duration, pass or fail, and the last 1,500 characters of output. |

## Queue

A job goes `queued` → `running` → `done`, or ends `failed` or `cancelled`.

- `queue add "<title>" [--priority 1|2|3] [--max-attempts n]`. Priority 1 is the most urgent. Default 2.
- `queue claim <owner> [--lease-min n]` gives the most urgent queued job to an owner for a lease (default 10 minutes).
  When nothing is queued, it prints "no queued job".
- `queue heartbeat <id> <owner>` renews the lease. Do this while working.
- `queue done <id> <owner>` and `queue fail <id> <owner> <reason>` finish a job you own.
- `queue retry <id>` puts a failed or cancelled job back with a fresh attempt budget.
- `queue cancel <id>` stops a job that is not finished.
- `queue reclaim` requeues jobs whose lease ran out. Every claim does this first.

A job whose lease runs out is **stalled**: its agent stopped renewing it. It goes back to the queue with
the reason recorded, or to `failed` once it has used its attempts (default 3).

## Status and liveness

`status` prints the orchestrator's state, job counts, stalled jobs, jobs waiting over an hour, and failing builds.

| Orchestrator | Meaning |
|---|---|
| alive | The last beat is under two minutes old. |
| stale | The beat is old, but the process still exists (probably hung). |
| dead | The beat is old, and the process has gone. |
| never seen | No beat file. |

`status --check` exits 1 when anything needs attention, so cron or a script can act on it.

## Builds

`build typecheck`, `build lint` and `build test` run the project's own checks, record the result, and exit 1 on failure.
`builds [n]` shows the latest results. A build counts as failing from its newest run.

## Diagnostics

- `diagnose` checks node (22.18 or newer), git, the folder, the queue file, the lock and the runner. It exits 1 if any fail.
- `selftest` exercises the queue, lease expiry, the lock, the beat and the build history in a scratch folder.
  Use it after changing the command center, or on a new machine.
- `insights` reports patterns: a build failing two runs in a row, the same error on two or more jobs,
  two or more stalls, and a passing build taking twice its usual time. Each finding says what to change.

## MCP tools

`npm run command -- mcp` serves the same commands as tools over stdio: `command_status`, `queue_list`,
`queue_add`, `queue_claim`, `queue_heartbeat`, `queue_done`, `queue_fail`, `build_run`, `command_insights`, `builds_recent`.
A tool that fails returns its message as an error the agent can read.

## Not connected yet

- The runner writes its beat but does not take jobs from the queue. Deciding that is a change to live behaviour.
- `diagnose` and `selftest` have no MCP tools yet.
- The queue file is JSON. It is safe for a few writers on one computer, not for many machines sharing one folder.
