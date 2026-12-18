---
status: done
---
# Overnight loop, iteration 41: idle scan

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:05
- **Finished at:** 2026-12-18 09:20

## Asked
After iteration 40's redraw loop: look for other hidden work on idle pages.

## Plan
- [x] Scan 16 pages idle for 6 s: DOM nodes added and requests
- [x] The relative-time clock rewrote every time label every second, even unchanged (and each rewrite went through the translator): write only when the text changes
- [x] French labels still translated and still ticking

## Decisions
- Polling on Branches, Requests and Carte (every 2 s, same answer) is intended live data and stays.

## Files touched
`ui/lib/format.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Pages with many times on them (Activity, Branches) do far less work while idle.

## Retro
- Duration: 15 min. Verified how: idle scan before and after (Activity 820 to 63 nodes in 6 s, Branches 263 to 29), French check.
- Perfect? yes. Follow-up: keep `idle.mjs` in the QA kit.
