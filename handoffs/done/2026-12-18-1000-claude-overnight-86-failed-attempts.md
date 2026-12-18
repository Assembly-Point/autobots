---
status: done
---
# Overnight 86: Activity counts failed attempts

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:55 (local)
- **Finished at:** 2026-12-18 10:10

## Asked
Overnight loop iteration 86. The morning audit found Activity saying "errors 0" next to "14 attempts in 24h", all of which had failed.

## Plan
- [x] Server: `deliveryStats` sends `failed24h` (engine error, verify failed, conflict; not no-change, cancelled or interrupted)
- [x] Activity: the attempts tile shows "N failed" or "all failed" in red under its label
- [x] "errors" tile renamed "errors logged" (it counts log entries only)
- [x] test in `test/views.test.ts`
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- A fifth tile pushed the 24 h chart onto its own row on desktop; folded the count into the attempts tile instead.

## Files touched
- `src/views.ts`, `test/views.test.ts`, `ui/views/activity.js`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
Activity's "attempts in 24h" tile now says how many of them failed, in red. The "errors" tile is renamed "errors logged": it only counts log entries, so it could read 0 after a night of failed attempts.

## Retro
- **Duration:** about 15 minutes.
- **Verified how:** views tests (18 pass); sandbox `/api/state` shows `failed24h: 14` of 14; tile row looked at at 1366 and 390 px.
- **Wasted time on:** nothing (one redo of the layout).
- **Faster next time:** check the row's tile count before adding a tile.
- **Perfect?** yes. The "success rate" tile still counts log events and shows "–" here; noted in the backlog.
