---
status: done
---
# Overnight loop, iteration 32: the morning after

- **Agent:** claude (Opus 5.5), story round by a Haiku subagent
- **Asked at:** 2026-12-18 05:25
- **Finished at:** 2026-12-18 05:40

## Asked
Story round: a user triages overnight failures on a phone.

## Plan
- [x] Reason in the task dialog
- [x] Failed merges: Home section, Merge again, red note, badge count
- [x] Full blocked reasons on a phone
- [x] needs.ts: sign-in branch, actionable timeout advice (tests)
- [x] Playwright at 390 and 1400 px

## Decisions
- A failed merge stays `delivered` on the server (no data model change); the UI recognises it with `mergeFailed()` in one place.

## Files touched
`src/needs.ts`, `test/needs.test.ts`, `ui/state.js`, `ui/components.js`, `ui/panels/drawer.js`, `ui/dialogs/task-detail.js`, `ui/views/home.js`, `ui/shell/render.js`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Morning after: failed merges on Home with Merge again, blocked reasons in the dialog and in full on a phone, sign-in and timeout advice.

## Retro
- Duration: 15 min. Verified how: unit tests, Playwright with injected state.
- Wasted time on: nothing notable.
- Faster next time: n/a. Perfect? no: Merge again not run against a real failing merge.
- Follow-up: three backlog items from the same round.
