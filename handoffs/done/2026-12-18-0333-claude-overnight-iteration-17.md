---
status: done
---
# Overnight loop, iteration 17: estimates labelled, Settings and Providers

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:20
- **Finished at:** 2026-12-18 03:45

## Asked
Eighth audit round (Settings and Providers), low-risk items.

## Plan
- [x] "est." on list-price costs and money saved, source on hover
- [x] "Quota left" label
- [x] Settings import names skipped keys
- [x] Computers count links carry the filter
- [x] Readable count on selected filter buttons
- [x] Reset key Undo (rejected: the key never reaches the browser)

## Decisions
- "est. money saved" loses its green: an estimate should not look like a result.

## Files touched
ui/views/requests.js, ui/views/providers-overview.js, ui/views/providers.js, ui/views/settings.js, ui/views/computers.js, ui/app.css, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Estimates marked, Quota left, import skips named, Computers links, count pill.

## Retro
- Duration: 25 min
- Verified how: Playwright clicks and screenshots, full suite.
- Wasted time on: nothing notable.
- Faster next time: n/a
- Perfect? yes
- Follow-up: none
