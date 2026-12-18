---
status: done
---
# Overnight loop, iteration 10: bulk select on Tasks, toasts in dialogs

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:50
- **Finished at:** 2026-12-18 04:20

## Asked
Backlog: bulk actions on the Tasks tab; Undo toasts that cannot be pressed under a dialog.

## Plan
- [x] Toast host inside the open modal dialog
- [x] Tick boxes on Queued and Blocked with Cancel N (Undo) and Retry N
- [x] Playwright with real cancel and undo on the sandbox
- [x] Docs

## Decisions
- New module for the Tasks selection instead of moving Home's: Home's has cause groups and confirm dialogs, and works.
- Cancel N uses Undo, not a confirm, per the design system.

## Files touched
ui/lib/dialog.js, ui/views/tasks-pick.js, ui/views/tasks.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Bulk cancel and retry on Tasks; Undo works under dialogs.

## Retro
- Duration: 30 min
- Verified how: Playwright, state checked through the API.
- Wasted time on: trying a popover for toasts (inert under a modal too).
- Faster next time: top layer items opened after a modal are still inert; put the content in the modal.
- Perfect? yes
- Follow-up: none
