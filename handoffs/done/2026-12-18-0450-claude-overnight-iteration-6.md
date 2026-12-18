---
status: done
---
# Overnight loop, iteration 6: big task lists, stuck states

- **Agent:** claude (Opus 5.5), Haiku auditor
- **Asked at:** 2026-12-18 04:20
- **Finished at:** 2026-12-18 04:50

## Asked
Third audit round (scale, error recovery) and its top fixes.

## Plan
- [x] Tasks list in pages of 100
- [x] Git job poll: give up after ~30 s, free the buttons when the job is gone
- [x] remote Projects read: retry and an empty state with "Try again now"
- [x] log a failed reported-fix check
- [x] changelog line; checks; Playwright with 116 tasks

## Decisions
- Page size 100, so the usual lists never show the button.
- Skipped the O(rows x repos) micro-optimisations: no measurable cost at tens of repos.

## Files touched
- `ui/views/tasks.js`, `ui/views/projects/bulk.js`, `ui/views/projects/table.js`, `src/routes/tasks.ts`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`

## Changelog line
Long task lists load in pages, and the Projects page no longer gets stuck on "Working…" or "Reading…".

## Retro
- **Duration:** ~30 min.
- **Verified how:** Playwright with 116 seeded tasks; typecheck for the failure paths.
- **Wasted time on:** nothing.
- **Faster next time:** n/a.
- **Perfect?** no: the Git job and remote-read failure paths were not exercised in a browser.
- **Follow-up:** none needed unless it recurs.
