---
status: done
---
# The server watches itself: watchdog loop and findings history

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 01:41 (third PR of the command center ask)
- **Finished at:** 2026-12-18 03:30

## Asked
Detect stalled agents, unfinished tasks and failed builds without someone running `autobots status`, and find the
problems that keep coming back.

## Plan
- [x] `src/findinglog.ts`: FindingTracker (open/close with durations, restored after a restart), data/findings.jsonl, recurring()
- [x] `src/watchloop.ts`: once a minute in the server; new problems logged once, critical ones notified (desktop + webhook)
- [x] `insights` (CLI and MCP) adds recurring problems from the history
- [x] `notify()` in notify.ts shared by toasts, `watch` and the loop; `WatchNews` webhook payload
- [x] tests: test/watchloop.test.ts; docs: command-center.md, configuration.md (findings.jsonl, webhook payload)

## Decisions
- No config switch: NOTIFY=off already silences desktop notifications, the webhook is opt-in, the log lines are cheap.
- A paused runner is not reported by the loop (your choice, not news). The first look waits one interval after start.

## Files touched
- `src/findinglog.ts`, `src/watchloop.ts`, `src/server.ts` (3 lines), `src/notify.ts`, `src/webhook.ts`, `src/watchdog.ts`, `src/opstools.ts`, `src/cc-cli.ts`
- `test/watchloop.test.ts`, `docs/command-center.md`, `docs/configuration.md`, `CHANGELOG.md`

## Changelog line
autobots now watches itself ... (CHANGELOG.md 2026-12-18).

## Retro
- **Duration:** about 35 minutes.
- **Verified how:** unit tests; a sandbox server (port 4792) with a blocked task and a blocked CI task: after 60 s, events.jsonl had one err and two warn watchdog lines and findings.jsonl three opens.
- **Wasted time on:** nothing.
- **Faster next time:** n/a.
- **Perfect?** no: the dashboard does not show the watchdog's findings as their own panel yet (they appear in the activity feed).
- **Follow-up:** a "Health" card on the dashboard Home reading the same findings (needs a GET /api/findings route).
