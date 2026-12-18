---
status: done
---
# Overnight loop, iteration 51: lighter task log dialog, one meaning for "delivered"

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 13:30
- **Finished at:** 2026-12-18 13:45

## Asked
Two open items from the iteration 50 audit.

## Plan
- [x] Task log dialog: a finished task is read again every 15 s instead of every 2 s (each read sends every attempt's log); Retry switches back to the quick pace at once
- [x] The full-log read sends the newest 200 kB of each attempt, so a runaway log cannot make each poll megabytes
- [x] "Delivered in 24h" (Home, Agents, Computers) no longer counts a delivery whose merge failed, like the welcome-back card; one predicate on the server (`mergeFailedTask` moved to views.ts, re-exported by store.ts)
- [x] views test

## Files touched
`ui/dialogs/task-detail.js`, `src/routes/tasks.ts`, `src/views.ts`, `src/store.ts`, `test/views.test.ts`.

## Retro
- Duration: 15 min. Verified how: views, store and away tests, lint, typecheck, full suite.
- Perfect? yes.
