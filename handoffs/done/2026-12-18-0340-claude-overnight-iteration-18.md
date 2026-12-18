---
status: done
---
# Overnight loop, iteration 18: phone Projects, task details in the link, Request log keyboard

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:35
- **Finished at:** 2026-12-18 03:45

## Asked
Open backlog items: phone Projects double heading, task-detail dialog URL, keyboard access.

## Plan
- [x] Phone-only table heading
- [x] Dialog task in the address (replaceState, Back unchanged)
- [x] Fix TypeError closing the dialog opened from a menu
- [x] Request log rows by keyboard, focus kept across rebuilds

## Decisions
- The dialog reuses the drawer's `#tasks/<id>` address: a reload opens the task panel, which shows the same task.
- Rows keep the table row role (no role=button on a tr); Enter and Space are handled directly.

## Files touched
ui/views/projects/table.js, ui/app.css, ui/dialogs/task-detail.js, ui/panels/drawer.js, ui/views/requests.js, ui/shell/render.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Task details in the link, menu crash fixed, Request log keyboard, phone Projects heading.

## Retro
- Duration: 15 min
- Verified how: Playwright with an injected request stream, screenshots.
- Wasted time on: guessing which page shows the blocked-task menu; calling the module directly was faster.
- Faster next time: import UI modules in page.evaluate to test a code path without staging data.
- Perfect? yes
- Follow-up: none
