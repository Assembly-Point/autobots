---
status: done
---
# Overnight loop, iteration 56: fixes from a new-user story round

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 07:40
- **Finished at:** 2026-12-18 08:00

## Asked
Haiku story round: a first-time Windows user, someone stopping spend tonight, someone moving to a new computer, someone clicking a notification. 8 findings, checked in the code.

## Plan
- [x] Pause: the header says "Paused · 2 still running" (click opens them), and the button says it stops new tasks only
- [x] Spend caps with no spend figure say "not enforced" in amber instead of grey "spend unknown"; the caps dialog says a cap needs a spend figure
- [x] Settings import says how to restart, and "Nothing new to apply" when nothing changed; Export says project folders are left out
- [x] Notifications: the button says "while this page is open"; a blocked task notifies "Task failed or needs you"
- [x] Windows install hints for Node, Git and gh end with "then restart autobots so it sees it"
- [-] Not done: a dashboard switch for disabledProviders (medium, new endpoint), Android notification support (service worker), real spend source

## Files touched
`ui/shell/render.js`, `ui/index.html`, `ui/views/accounts.js`, `ui/views/settings.js`, `ui/lib/task-notify.js`, `src/firstrun.ts`, fr/es catalogs.

## Retro
- Duration: 20 min. Verified how: Playwright (pill and title in English and French), firstrun and i18n tests, lint, typecheck.
- Perfect? yes.
