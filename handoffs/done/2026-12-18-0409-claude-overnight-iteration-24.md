---
status: done
---
# Overnight loop, iteration 24: connecting a provider on a phone

- **Agent:** claude (Opus 5.5), audit by a Haiku subagent
- **Asked at:** 2026-12-18 04:02
- **Finished at:** 2026-12-18 04:10

## Asked
Tenth audit round: Subscriptions and adding a provider key, on a phone.

## Plan
- [x] Friendly network error in api()
- [x] Typed keys kept across rebuilds; empty Save message
- [x] Subscriptions dialogs busy state
- [x] Chart tip on touch
- [x] Visible reason for the disabled test email; plain "Needs a key"
- [x] Keyboard on recent attempt rows

## Decisions
- Typed keys live in memory only (a Map), cleared on a successful save, never in storage.
- The browser's own network text stays in the error report (Copy for AI), not on screen.

## Files touched
ui/lib/api.js, ui/panels/ask.js, ui/views/providers.js, ui/views/usage.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Connecting a provider on a phone: keys kept, plain errors, busy Save, touch tip.

## Retro
- Duration: 10 min
- Verified how: Playwright at 390 px with held and aborted requests.
- Wasted time on: render(true) does not rebuild without a state change; leaving the page and coming back does.
- Faster next time: mark a node, navigate away and back, check the mark is gone.
- Perfect? no (chart tip not tried on a real touch device)
- Follow-up: none needed beyond that check
