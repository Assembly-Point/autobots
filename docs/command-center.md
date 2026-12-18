# Command center

One terminal view of everything autobots is doing and everything that is wrong, for you or for an AI agent that
manages autobots for you. It reads the running server, and when the server is down it reads `data/state.json` from
disk, so "is it alive, and what was it doing" always has an answer.

| Command | What it does |
| --- | --- |
| `status [--json]` | Whether autobots runs (version, uptime, last scheduler tick), what is running, and every problem right now, worst first, each with the command that fixes it. Exits with 2 when a problem is critical, so a script or a scheduled task can alert on it. |
| `watch [--every <s>]` | `status`, refreshed every 15 seconds. Each new critical problem also raises a desktop notification (`NOTIFY=off` turns them off). |
| `queue` | The execution queue in the order the scheduler takes it (priority, then your project order, then age), with why each task waits, and the blocked tasks that retry by themselves. |
| `insights [--days <n>] [--json] [--propose]` | Recurring inefficiencies over the last 14 days (or `n`): delivery rate per engine, checks or errors that stop several tasks, tasks that keep failing, the slowest stages, and which engine to escalate each blocked task to. `--propose` puts one task per recurring failure in the inbox, asking for the root cause to be fixed (never by skipping tests); you approve it. The same problem is never proposed twice. |
| `escalate <id> [engine]` | Retry a blocked task with another engine. Without one, the ready engine with the best delivery record that this task has not tried yet. |
| `pause`, `resume` | Stop starting new tasks (running ones finish), or start again. |
| `ops-mcp` | Serve the same views and actions as MCP tools on stdio (see below). |
| `selftest [--keep]` | Start a throwaway autobots (its own data folder, one empty git project, a free port, paused), drive its API the way the CLI and an agent do, stop it, and check that what it saved survives. Never touches your data or runs a task. Exits with 1 when a check fails; `--keep` leaves the temp folder to look at. |

## What `status` looks for

| Problem | Level | How it is found |
| --- | --- | --- |
| autobots is not running | critical | Nothing answers on the port. Tasks that were running are listed as cut short; they are queued again at the next start. |
| The scheduler is stuck | critical | The server answers but its loop has not ticked for ten poll intervals (at least two minutes). |
| A stalled agent | warning, critical past twice the limit | A running attempt with no new stage for 20 minutes, or three times the usual length of its stage on this computer, whichever is longer. |
| No engine can take the queue | critical | Tasks are queued and every engine in the order is out (limit, errors, not installed). |
| CI failing on a default branch | warning, critical once its fix task is blocked | An open task created from a failing workflow. |
| A failed deploy with no fix task | critical | The task's deploy state. |
| Blocked, waiting or forgotten work | warning or info | Blocked tasks that need you, queued tasks waiting over 6 hours, an inbox older than 3 days, pull requests unmerged after 2 days. |
| An engine paused for a while | info | Usage limit or repeated errors, with when it is back. |

## The watchdog inside the server

The running server applies the same rules once a minute, so problems are noticed while nobody is looking. Each new
problem is written once to the activity feed (and `events.jsonl`); a critical one also raises a desktop notification
(`NOTIFY=off` turns them off) and, when `notifyWebhook` is set, one POST with `"event": "watchdog"`. Every problem's
start and end go to `data/findings.jsonl`, and `insights` lists the ones that came back three times or more in its
window (for stalls, per engine), with how long they lasted in all.

`insights` only counts finished attempts in its window, and says how many it read. Failures that also happen on the
base commit (`preexisting`) are left out of "recurring failures": they are the base's problem, and a CI task covers
them. "Better engine" means "delivered more often on this computer", never a guess about models.

## For agents: `ops-mcp`

`autobots ops-mcp` is a Model Context Protocol server on stdio with these tools: `autobots_status`, `autobots_queue`,
`autobots_insights`, `autobots_propose_fixes`, `autobots_task`, `autobots_add_task`, `autobots_retry` and `autobots_escalate`. Nothing in it
deletes, merges or deploys, and proposed fixes wait in the inbox for you. To give Claude Code these tools, from the autobots folder:

```sh
claude mcp add autobots-ops -- node src/cli.ts ops-mcp
```

It talks to the server on the configured port (`--port` and `--home` work as for other commands) and sends the token
when one is set.

## Self-test

`autobots selftest` checks the whole loop in about ten seconds: the server starts and answers `/api/health`, the
scheduler ticks, the project is found, a task is queued and stays queued while paused, `status` sees it alive with
nothing critical, the MCP tools answer, the task can be cancelled, the server stops cleanly on SIGTERM, and the
cancelled task is still in `state.json` afterwards. Run it after pulling changes, or from a scheduled task. The test
suite runs it too (`test/selftest.test.ts`).
