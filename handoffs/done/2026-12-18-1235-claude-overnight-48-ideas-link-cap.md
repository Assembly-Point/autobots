---
status: done
---
# Overnight loop, iteration 48: Ideas tab in the link, and the 40-idea cap said out loud

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 12:25
- **Finished at:** 2026-12-18 12:40

## Asked
Two Ideas findings from the iteration 47 audit.

## Plan
- [x] The tab picked for you (first non-empty) is written to the link, so a copied link opens the same tab
- [x] The server sends `ideasOpen` (all open ideas); when the page shows only the newest 40 it says "Showing the newest 40 of N open ideas."
- [x] Playwright with 40 ideas and ideasOpen 57: hash `#ideas?tab=debating`, note shown; screenshot

## Files touched
`src/server.ts`, `ui/views/ideas.js`, `ui/app.css`, fr/es catalogs, `.overnight/*`, `CHANGELOG.md`.

## Retro
- Duration: 15 min. Verified how: Playwright with an injected state, lint, typecheck, views and server tests.
- Perfect? yes. Follow-up: "Highest score" still sorts only the newest 40 (BACKLOG).
