---
status: done
---
# Overnight loop, iteration 29: when git says no

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 04:40
- **Finished at:** 2026-12-18 04:50

## Asked
Close the two Projects items left from iteration 28 (stale open detail, raw git output in failure notes).

## Plan
- [x] Re-read an open detail when its row's git state moves
- [x] Plain sentences for common git refusals, raw text kept under "What git said"
- [x] Phone: note lines readable; translate the note parts
- [x] Tests, screenshots desktop and phone (fr)

## Decisions
- Translate at the job row (`row.step`), keep the server's `OpResult.detail` unchanged: only the table shows it, and other callers keep git's text.
- Match on English git output; an unknown message is shown as is.

## Files touched
`src/gitwhy.ts`, `test/gitwhy.test.ts`, `src/projectstatus.ts`, `ui/views/projects/table.js`, `ui/views/projects/bulk.js`, `ui/views/projects/facts.js`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Projects: failed Git actions explained in plain words with the next step; open changed-file lists refresh; readable on a phone.

## Retro
- Duration: 10 min. Verified how: unit tests, Playwright with a real file change in the sandbox, injected failure note at 1400 px en and 390 px fr.
- Wasted time on: nothing notable.
- Faster next time: n/a. Perfect? no: no real failing push was run (sandbox repos have no remote).
- Follow-up: none.
