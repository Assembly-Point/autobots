---
status: done
---
# Overnight loop, iteration 42: accessibility scan

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:25
- **Finished at:** 2026-12-18 09:50

## Asked
Accessibility pass on tonight's UI: axe-core (WCAG 2 A and AA) on 16 pages, light and dark.

## Plan
- [x] Baseline: colour contrast failed on 5 pages in light (status chips, project tags, up to 12 nodes a page) and 7 in dark (tags, selected segments, the count in a green button)
- [x] Tints behind chips and tags lowered (light 6%, dark 9%); light status colours a shade darker (2 to 6% black); dark accent #4493f8 (GitHub's own text blue); the count in a primary button on a darker overlay
- [x] Re-scan: 0 contrast failures in light and dark; screenshots checked in both

## Decisions
- `nested-interactive` on Providers (a Test now button inside the row's summary) left: moving it changes the row layout, backlog.

## Files touched
`ui/app.css`, `ui/views/settings.js` (theme swatches), `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Status chips, project tags and selected options are readable for everyone in light and dark (WCAG AA contrast).

## Retro
- Duration: 25 min. Verified how: axe-core before and after on 16 pages × 2 themes, screenshots.
- Faster next time: keep `a11y.mjs` (axe from the npm tarball) in the QA kit.
- Perfect? no: Providers summary still nests a button. Follow-up in BACKLOG.
