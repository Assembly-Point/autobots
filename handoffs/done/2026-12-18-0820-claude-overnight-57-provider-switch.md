---
status: done
---
# Overnight loop, iteration 57: turn a provider on or off from the dashboard

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:05
- **Finished at:** 2026-12-18 08:20

## Asked
Iteration 56 story round: someone stopping spend tonight could not switch a provider off; the page said to edit config.json.

## Plan
- [x] `POST /api/providers/:id/enabled {on}`: takes effect at once (registry off list) and is saved to `disabledProviders` in config.json; a failed save puts it back
- [x] Provider row: Turn off (Undo in the notice) or Turn on; the overview's "Turned off" line has Turn on
- [x] `autobots doctor` fix text points to Settings > Providers first
- [x] Server test (off, on, saved file, 404, 400); Playwright: Turn off, status, Undo, no page errors; screenshot

## Files touched
`src/providers/registry.ts`, `src/routes/accounts.ts`, `src/cli.ts`, `ui/views/providers.js`, `ui/views/providers-overview.js`, `test/server.test.ts`, fr/es catalogs.

## Retro
- Duration: 15 min. Verified how: server provider tests 8 pass (1 new), lint, typecheck, Playwright against the sandbox (its config.json ends as it started).
- Perfect? yes.
