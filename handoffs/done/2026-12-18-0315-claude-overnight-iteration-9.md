---
status: done
---
# Overnight loop, iteration 9: Tasks filters in the link, Go to…

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:15
- **Finished at:** 2026-12-18 03:45

## Asked
Backlog items from the fifth audit: URL state for Tasks, discoverable Ctrl+K.

## Plan
- [x] Filters after "?" in the hash, parsed and applied on route
- [x] replaceState on change, pushState only for page or drawer changes
- [x] Sidebar "Go to…" entry
- [x] Tests and Playwright

## Decisions
- Only Tasks writes a query for now; other lists can reuse `ui/lib/listurl.js`.
- A link with any filter replaces all three; a link without keeps the remembered ones.

## Files touched
ui/lib/listurl.js, ui/panels/drawer.js, ui/shell/render.js, ui/views/tasks.js, ui/lib/prefs.js, ui/shell/sidebar.js, ui/app.css, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, test/listurl.test.ts, .overnight/*

## Changelog line
Tasks filters in the address; sidebar "Go to…".

## Retro
- Duration: 30 min
- Verified how: unit tests, Playwright on six routes.
- Wasted time on: screenshots taken under the splash; wait 3.5 s.
- Faster next time: same.
- Perfect? yes
- Follow-up: none
