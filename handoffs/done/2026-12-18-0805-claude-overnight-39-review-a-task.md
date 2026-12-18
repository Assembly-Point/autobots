---
status: done
---
# Overnight loop, iteration 39: reviewing a delivered task, goals

- **Agent:** claude (Opus 5.5), audit by a Haiku subagent
- **Asked at:** 2026-12-18 08:05
- **Finished at:** 2026-12-18 08:30

## Asked
Story round: Hugo reviews a delivered task (panel, Changes, log) and his goals. Also refreshed OVERNIGHT_REPORT.md.

## Plan
- [x] A goal whose project errored read "Done": now "Needs you" (test)
- [x] A goal's tasks are never pruned from history, so its progress does not fall back to 0 with rows "queued" (test)
- [x] A goal with nothing planned shows "No task was needed." instead of a full green bar
- [x] Changes: a failed read offers Try again (no retry loop on live updates)
- [x] The output of a finished task is read once per change, not every 1.5 s (seen: 0 requests in 6 s)
- [x] French and Spanish for the panel and goal strings
- [x] Playwright with injected state and intercepted requests

## Decisions
- Large diffs built up front (finding 4) left for later: medium risk in the panel code.

## Files touched
`src/views.ts`, `src/store.ts`, `test/views.test.ts`, `test/store-prune.test.ts`, `ui/components.js`, `ui/views/task-diff.js`, `ui/panels/drawer.js`, fr/es catalogs, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Goals tell the truth about errored or empty plans and keep their history; Changes can be retried; idle task output stops polling.

## Retro
- Duration: 25 min. Verified how: unit tests, Playwright (diff 500 then retry, log request count).
- Wasted time on: Playwright clicks in the panel detach because the panel is rebuilt on every state frame; used a DOM click.
- Perfect? no: the panel rebuilds so often that a slow click can miss; noted in BACKLOG.
