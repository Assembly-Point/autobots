---
status: done
---
# Overnight loop, iteration 8: power-user fixes

- **Agent:** claude (Opus 5.5), Haiku auditor
- **Asked at:** 2026-12-18 02:40
- **Finished at:** 2026-12-18 03:10

## Asked
Fifth audit round (returning power user) and its top fixes.

## Plan
- [x] No double queueing in New task
- [x] Approve all scoped to the shown project, with a count
- [x] "Edit as a new task" in the drawer menu
- [x] Filter caret, shortcuts behind dialogs
- [x] Playwright check, docs

## Decisions
- "Edit as a new task" lives in the drawer menu only; rows stay uncluttered.
- The edited request becomes the kept draft, so closing the dialog by accident keeps it.

## Files touched
ui/dialogs/new-task.js, ui/panels/drawer.js, ui/views/tasks.js, ui/shell/boot.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
"Edit as a new task", no double queueing, scoped Approve all, filter caret.

## Retro
- Duration: 30 min
- Verified how: Playwright with the task POST intercepted.
- Wasted time on: nothing notable.
- Faster next time: intercept writes in Playwright instead of seeding and cancelling.
- Perfect? no: Approve all scoping not seen in a browser (no inbox tasks in the sandbox).
- Follow-up: see OPEN.md
