---
status: done
---
# Overnight loop, iteration 31: Carte by keyboard and by link

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 05:10
- **Finished at:** 2026-12-18 05:22

## Asked
Backlog: Carte nodes by keyboard, Carte selection in the address.

## Plan
- [x] Nodes as buttons, Enter/Space selects, focus kept across repaints
- [x] `#carte?sel=` in listurl, read on build, written on select
- [x] Selected ring; "Free" instead of hardcoded "Gratuit"
- [x] Test, Playwright with injected graph, desktop and phone

## Decisions
- Focus is tracked in module state (`CARTE.kbd`) because the whole page can be rebuilt; a pointer click outside a node clears it so a repaint never steals focus.

## Files touched
`ui/views/carte.js`, `ui/lib/listurl.js`, `test/listurl.test.ts`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Carte: keyboard access, selection kept in the link, "Free" in English.

## Retro
- Duration: 12 min. Verified how: unit test, Playwright (keyboard, poll, link), screenshots 1400 and 390 px.
- Wasted time on: first QA had no graph data (sandbox has no traffic): inject `/api/graph`.
- Faster next time: reuse qa51.mjs. Perfect? yes.
- Follow-up: none.
