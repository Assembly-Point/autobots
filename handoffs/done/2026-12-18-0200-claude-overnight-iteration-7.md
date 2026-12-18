---
status: done
---
# Overnight loop, iteration 7: Setup commands, touch targets

- **Agent:** claude (Opus 5.5), Haiku auditor
- **Asked at:** 2026-12-18 02:00
- **Finished at:** 2026-12-18 02:35

## Asked
Fourth audit round (onboarding, phone) and its top fixes.

## Plan
- [x] Copy buttons copy only runnable commands
- [x] Step number in the first-task card
- [x] Bigger touch targets on coarse pointers
- [x] Test, screenshots, docs

## Decisions
- Split hints in the UI (`ui/lib/cmdhint.js`) rather than reshaping the server strings, so the CLI onboarding keeps its one-line hints.
- Touch sizes only under `pointer: coarse`, so desktop density is unchanged.

## Files touched
ui/lib/cmdhint.js, ui/views/setup.js, ui/app.css, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, test/cmdhint.test.ts, .overnight/*

## Changelog line
Setup's Copy buttons copy only the command, and buttons and chips are easier to tap on a phone.

## Retro
- Duration: 35 min
- Verified how: unit test over every real hint; Playwright with touch emulation and injected state.
- Wasted time on: the Setup page route is `#onboarding`, not `#setup`.
- Faster next time: inject state with `page.route` on `/api/state` and abort `/api/events`.
- Perfect? yes
- Follow-up: none
