---
status: done
---
# Overnight 85: away card counts tasks that kept failing

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:45 (local)
- **Finished at:** 2026-12-18 09:55

## Asked
Overnight loop iteration 85. The morning audit (iteration 84) said Home has no "while you were away" recap.

## Plan
- [x] Found the existing away card (`ui/lib/away.js`): it hid when nothing was delivered or blocked, and tasks whose engine failed go back to the queue, so a night of failures showed nothing
- [x] `awaySummary` counts queued tasks whose last attempt was an engine error that ended after you left
- [x] Home chip "N tasks kept failing" opens the queue
- [x] tests in `test/away.test.ts`
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Counted by the attempt's end time, not `updated`, so an old failure touched later does not count.

## Files touched
- `ui/lib/away.js`, `ui/views/home.js`, `test/away.test.ts`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
The "Since you last looked" card on Home now also counts tasks whose engine kept failing while you were away, so a night of failures no longer looks like a quiet one.

## Retro
- **Duration:** about 10 minutes.
- **Verified how:** away tests (5 pass); Playwright with last-seen set 10 h back: card shows "6 tasks kept failing" at 1366 and 390 px, and in French; screenshots looked at.
- **Wasted time on:** nothing.
- **Faster next time:** grep for an existing feature before taking an audit's "missing" at face value.
- **Perfect?** yes.
