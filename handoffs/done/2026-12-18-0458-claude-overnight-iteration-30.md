---
status: done
---
# Overnight loop, iteration 30: Ask AI links

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 04:58
- **Finished at:** 2026-12-18 05:10

## Asked
Backlog item: the Ask AI project and chat are not in the address.

## Plan
- [x] `ide` keys in listurl, written on every chat paint
- [x] Read the link on build; open a linked chat in its own project; say when it is gone
- [x] Test in listurl; Playwright on fresh loads and in-page link changes

## Decisions
- URL key `repo` (as on other pages) maps to its own view field `ideRepo`, so the Tasks project filter is not touched.
- A missing chat is an info toast, not an error.

## Files touched
`ui/views/ide.js`, `ui/lib/listurl.js`, `test/listurl.test.ts`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Ask AI keeps the project and the conversation in the link.

## Retro
- Duration: 12 min. Verified how: unit test, Playwright (7 scenarios, 1400 and 390 px).
- Wasted time on: nothing notable.
- Faster next time: n/a. Perfect? yes.
- Follow-up: none.
