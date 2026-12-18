---
status: done
---
# Overnight loop, iteration 36: back after a week

- **Agent:** claude (Opus 5.5), story by a Haiku subagent
- **Asked at:** 2026-12-18 06:50
- **Finished at:** 2026-12-18 07:15

## Asked
Story round: Julie comes back after 9 days with the runner left on.

## Plan
- [x] History pruning (300 closed tasks) never drops a delivery whose merge failed (test)
- [x] Welcome-back card: "could not merge" counted apart, never as delivered (test), jumps to the section
- [x] Durations past a day read "9d 2h" instead of "218h 05m" (fr "9 j 2 h")
- [x] Welcome-back card wraps cleanly on a phone (it squeezed the sentence to one word per line)
- [x] Playwright with injected state, 1400 px English and 390 px French

## Decisions
- Flagging tasks stuck for days on Home needs the watchdog findings in the state: left in the backlog.

## Files touched
`src/store.ts`, `test/store-prune.test.ts`, `ui/lib/away.js`, `test/away.test.ts`, `ui/lib/format.js`, `ui/views/home.js`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Back after days away: failed merges stay listed, counted on the welcome card, durations in days.

## Retro
- Duration: 25 min. Verified how: unit tests, Playwright screenshots at both widths.
- Wasted time on: a QA script with relative screenshot paths wrote into the repo when run from it (removed, untracked); the sandbox serves CSS from memory, so it needs a restart after a CSS change.
- Faster next time: absolute paths in QA scripts. Perfect? yes. Follow-up: stale task flag (backlog).
