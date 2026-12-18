---
status: done
---
# Overnight loop, iteration 73: chart day values without hover

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:00
- **Finished at:** 2026-12-18 09:12

## Asked
Iteration 71 audit: the Statistics charts show a day's numbers only in an SVG hover title, so phones and keyboards cannot read them.

## Plan
- [x] `readableChart` in `ui/views/stats.js`: a readout line under each chart, starting on the latest day; tap, click or hover picks a day; Left, Right, Home and End step through days when the chart has focus; the chosen day is highlighted and scrolled into view
- [x] Tooltip text shared between the SVG title and the readout (`qualityTip`, `tokenTip`)
- [x] Playwright desktop and phone (touch): readout follows arrows, Home and a tap; no page errors

## Files touched
`ui/views/stats.js`, `ui/app.css`, fr/es catalogs, CHANGELOG.md.

## Retro
- Duration: 12 min. Verified how: Playwright with keyboard and touch, lint, typecheck.
- Perfect? yes.
