---
status: done
---
# Overnight loop, iteration 3: "since you last looked", undoable panel cancel

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 02:30
- **Finished at:** 2026-12-18 03:10

## Asked
Next items from `.overnight/BACKLOG.md`.

## Plan
- [x] Home summary of what changed since the last visit (`ui/lib/away.js`)
- [x] task panel Cancel goes through `taskAction` (Undo)
- [x] Projects filter placeholder; Settings attention dot for screen readers
- [x] changelog line; tests, lint, typecheck; screenshots

## Decisions
- The last-seen time only advances while the tab is visible, so a background tab left open overnight still gets the summary.
- Blocked tasks keep Cancel in the menu: one main action per blocked task is an existing rule.
- Chip label "N waiting for you": "N need you" collided with an existing fr pattern that gave a singular.

## Files touched
- `ui/lib/away.js`, `ui/views/home.js`, `ui/shell/boot.js`, `ui/panels/drawer.js`, `ui/views/settings-frame.js`, `ui/views/projects/table.js`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `test/away.test.ts`, `.overnight/*`

## Changelog line
Home tells you what was delivered and what waits for you since you last looked.

## Retro
- **Duration:** ~40 min.
- **Verified how:** unit test, two Playwright scripts, screenshots desktop/phone/French.
- **Wasted time on:** other: fr pattern collision on "need you".
- **Faster next time:** check `i18n/fr.js` patterns before picking a label with a count.
- **Perfect?** yes; fr/es strings written by me.
- **Follow-up:** none.
