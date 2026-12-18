---
status: done
---
# Overnight loop, iterations 70 to 72: honest Providers heading, Statistics and AI accounts on phones

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:30
- **Finished at:** 2026-12-18 08:58

## Asked
70: my own Providers screenshot said "Connected 3" while all three rows said "Can't reach the server". 71 and 72: a Haiku audit of Statistics and AI accounts at 1300 and 390 px.

## Plan
- [x] Providers: heading "Your providers", count "answering/listed"
- [x] Statistics on phone: charts keep 600 px and scroll sideways (focusable region), labels sized in chart units to stay about 9 px; Engines table scrolls
- [x] Phone headings: a heading's note wraps onto its own line; AI accounts hides Refresh with no account
- [x] Playwright at 390 px: no page overflow (scrollWidth 390), screenshots checked; desktop unchanged (no scroll inside the boxes)

## Decisions
- Scroll rather than a second phone chart layout: one chart, no new code path.
- Left for later (backlog): per-day values for touch and keyboard, empty token axis, overlapping end labels.

## Files touched
`ui/views/providers.js`, `ui/views/stats.js`, `ui/views/accounts.js`, `ui/app.css`, fr/es catalogs, CHANGELOG.md.

## Retro
- Duration: 30 min. Verified how: Playwright screenshots at 390 and 1300 px, lint, typecheck.
- Wasted time on: screenshots of a section further down a page; element screenshots work better than scrolling.
- Perfect? yes.
