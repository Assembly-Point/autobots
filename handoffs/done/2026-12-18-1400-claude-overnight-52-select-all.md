---
status: done
---
# Overnight loop, iteration 52: "Select all N" on long Tasks lists

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 13:50
- **Finished at:** 2026-12-18 14:00

## Asked
Iteration 50 audit: with 150 blocked tasks the list shows 100, and Select all said "100 of 100 selected" and acted on 100 with no word about the other 50.

## Plan
- [x] The count says "100 of 150 selected"; once every row on screen is ticked, "Select all 150" takes the rest (like a mail client)
- [x] Retry and Cancel act on every selected task, also those below the fold; a selection is kept while those tasks still match the filter
- [x] Playwright with 150 injected blocked tasks: label, link, "Retry 150"; screenshot

## Files touched
`ui/views/tasks-pick.js`, `ui/views/tasks.js`, `ui/app.css`, fr/es catalogs.

## Retro
- Duration: 10 min. Verified how: Playwright (found and fixed a stray "null" in the label on the way), lint, typecheck.
- Perfect? yes.
