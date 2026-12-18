---
status: done
---
# Overnight loop, iteration 25: performance check, definitions on tap

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 04:10
- **Finished at:** 2026-12-18 04:17

## Asked
Backlog: render cost per live update, Subscriptions hover-only definitions, Claude sign-in text on a phone.

## Plan
- [x] Measure render cost on four pages
- [x] Shared `explainable()` in ui/lib/explain.js; Subscriptions tiles use it
- [x] Sign-in text and its French typography

## Decisions
- No render optimisation: measured cost is small, and the change would touch the core render path.
- Opened definitions go under the grid, not inside a tile (first version stretched the row; redone).

## Files touched
ui/lib/explain.js, ui/views/providers.js, ui/views/usage.js, ui/views/accounts.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Subscriptions definitions on tap; clearer Claude sign-in text.

## Retro
- Duration: 7 min
- Verified how: DevTools metrics; Playwright screenshots at two widths.
- Wasted time on: the first layout (definition inside the tile).
- Faster next time: full-width explanations under grids by default.
- Perfect? yes
- Follow-up: none
