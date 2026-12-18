---
status: done
---
# Overnight loop, iteration 75: "Retrying" instead of a calm "Queued", no "null" in task details

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:25
- **Finished at:** 2026-12-18 09:40

## Asked
Haiku journey test (returning user in the morning, phone and laptop): stuck tasks looked like calm queued work, and the task details showed "Queued null".

## Plan
- [x] `retryingTask` in `ui/state.js`: queued and the last attempt was an engine error
- [x] `taskBadge` shows an amber "Retrying" badge for it, with a title that says autobots retries on its own and where to see why
- [x] Task details: the status line drops null children (was the text "null") and shows the last reason for a retrying task
- [x] Playwright: 4 Retrying badges on Home in the sandbox, details show the reason, no page errors; full suite 1006 pass

## Decisions
- No server change: the runner keeps these tasks queued on purpose (it retries when the engine recovers). Offering "Retry with" for them needs server semantics: backlog.

## Files touched
`ui/state.js`, `ui/dialogs/task-detail.js`, fr/es catalogs, CHANGELOG.md.

## Retro
- Duration: 15 min. Verified how: Playwright screenshots of the row and details, lint, typecheck, full suite.
- Not unit-tested: `ui/state.js` needs a DOM to import.
- Perfect? yes.
