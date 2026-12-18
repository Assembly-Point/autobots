---
status: done
---
# Overnight 121: goals say when they need you, and can be stopped

## Asked
Overnight loop (Alex). A Haiku audit of goals (typed in Home, planned into tasks).

## Plan
- [x] rollup: a blocked task or failed merge makes the goal "attention" even while others run (src/views.ts)
- [x] Update the test that pinned "active" for open + blocked; add: a cancelled task does not interrupt a running goal
- [x] "Cancel the rest" on the goal card, with Undo (ui/components.js)
- [x] Phone layout: the bar takes its own line (ui/app.css)
- [x] Look at it: desktop English, phone French; the button cancels exactly the waiting and blocked tasks

## Decisions
- Running tasks are left to finish: cancelling mid-run loses work, and the per-task Cancel still exists.
- Undo instead of a confirm dialog, as on the Tasks list (design rule).

## Files touched
src/views.ts, test/views.test.ts, ui/components.js, ui/app.css, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
Goals: Needs you as soon as a task is blocked; Cancel the rest.

## Retro
- Duration: about 25 min.
- Verified how: views tests (18 pass), typecheck, lint, full suite; Playwright with faked POSTs: three cancels for two blocked and one inbox task; screenshots at 1366 and 390 px.
- Perfect? yes
- Follow-up: goal detection and planning progress in BACKLOG.
