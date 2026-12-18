---
status: done
---
# Overnight loop, iteration 67: vetoed ideas stop growing every state frame

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 10:05
- **Finished at:** 2026-12-18 10:15

## Asked
Iteration 66 audit: every vetoed idea, however old, rides in each state frame (every 5 s and on every change), and vetoes pile up for months.

## Plan
- [x] State sends the 100 most recently vetoed ideas (by veto time) and `ideasVetoed`, the total
- [x] Ideas page: the Vetoed count is the total, and "Showing the 100 most recently vetoed of N" when cut
- [x] Test: order by veto time, cap at 100, the 40 open ideas unchanged
- [-] Rejected: pausing module timers in a hidden tab (browsers already throttle hidden-tab timers to once a second or less)

## Files touched
`src/views.ts`, `src/server.ts`, `ui/views/ideas.js`, `test/views.test.ts`, fr/es catalogs.

## Retro
- Duration: 10 min. Verified how: views tests (17 pass), typecheck, lint.
- Perfect? yes.
