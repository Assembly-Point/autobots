---
status: done
---
# Overnight loop, iteration 16: busy buttons that survive updates

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:20
- **Finished at:** 2026-12-18 03:50

## Asked
Open backlog items: long-request feedback, error classes, jargon tags, score on touch.

## Plan
- [x] busyButton keeps busy state across panel rebuilds; "Still working…"
- [x] Score rule visible and corrected
- [x] Plainer project tags
- [x] Decide on server error classification (rejected, reasons in BACKLOG)

## Decisions
- The score rule text lives in ideas.js with a comment in brain.ts judge(): the UI cannot import the server module.

## Files touched
ui/lib/progress.js, ui/panels/drawer.js, ui/views/task-diff.js, ui/views/ideas.js, ui/views/project.js, src/brain.ts, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Busy task buttons, Still working, score rule, plainer tags.

## Retro
- Duration: 30 min
- Verified how: Playwright with requests held 17 s.
- Wasted time on: the first busy fix (iteration 14) only held because the test was shorter than a live update.
- Faster next time: test busy states for longer than one update cycle.
- Perfect? yes
- Follow-up: none
