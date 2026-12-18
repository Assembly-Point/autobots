---
status: done
---
# Overnight loop, iteration 34: ideas and branches

- **Agent:** claude (Opus 5.5), audit by a Haiku subagent
- **Asked at:** 2026-12-18 05:58
- **Finished at:** 2026-12-18 06:15

## Asked
Twelfth audit round: Ideas and Branches.

## Plan
- [x] Branches: never "Merged" on a failed git check, no caching of failures (test)
- [x] Branches: state chips in the link
- [x] Ideas: Veto on Dropped, heading count, scores out of 10, missing reason
- [x] Sandbox with real branches, 1400 and 390 px

## Decisions
- An approve step before a picked idea becomes a task is a product change (new endpoint, autoQueue semantics): left in the backlog for Alex.

## Files touched
`src/branches.ts`, `test/branches.test.ts`, `ui/views/branches.js`, `ui/views/ideas.js`, `ui/lib/listurl.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Branches: "Could not check" instead of a false "Merged", state chips. Ideas: veto dropped ideas, scores out of 10.

## Retro
- Duration: 17 min. Verified how: unit test that failed before the fix, sandbox with real branches, Playwright.
- Wasted time on: QA selector also caught the Activity rows (same class): harmless.
- Faster next time: scope selectors to the list box. Perfect? no: Ideas changes not seen with real scout data.
- Follow-up: approve step for ideas (Alex's call).
