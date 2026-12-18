---
status: done
---
# Overnight loop, iteration 33: what the night left behind

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 05:42
- **Finished at:** 2026-12-18 05:55

## Asked
Close the three findings left from the iteration 32 story round.

## Plan
- [x] Reload the Activity ring from `events.jsonl` at start (test)
- [x] Home "delivered in 24h" wording and link
- [x] Activity count line; Retry all toast names the task
- [x] Sandbox restart, Playwright 390 px

## Decisions
- Read at most the last 256 KB of `events.jsonl`, since the file is never trimmed.

## Files touched
`src/store.ts`, `test/log-restore.test.ts`, `ui/views/home.js`, `ui/views/activity.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Activity keeps events across a restart; Home 24 h link; Retry all names the task.

## Retro
- Duration: 13 min. Verified how: unit tests, real sandbox restart, Playwright.
- Wasted time on: nothing notable.
- Faster next time: n/a. Perfect? yes.
- Follow-up: `events.jsonl` grows forever (noted, not a user-facing problem yet).
