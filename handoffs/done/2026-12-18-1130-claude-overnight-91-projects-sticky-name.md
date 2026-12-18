---
status: done
---
# Overnight 91: Projects table keeps the name in view

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:30 (local)
- **Finished at:** 2026-12-18 11:45

## Asked
Overnight loop iteration 91. The power-user audit measured the Projects table at 1588 px wide in a 1118 px box at 1440: the switches people come to change were off screen with no name beside them.

## Plan
- [x] Project column sticky (header and cells), with a background per row state and a divider
- [x] Version and Pushed hidden by default (only for people with no saved column choice)
- [x] Rejected "Show all" on Tasks: 1500 rows is about 54,000 DOM nodes rebuilt on every update and keystroke
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Selected and working rows layer the translucent dark-mode `--accent-bg` over `--bg`, so scrolled cells do not show through.

## Files touched
- `ui/views/projects/table.js`, `ui/app.css`, `CHANGELOG.md`

## Changelog line
The Projects table keeps the project name in view while you scroll sideways to the switches, and starts with Version and Pushed hidden (turn them back on under Columns).

## Retro
- **Duration:** about 15 minutes.
- **Verified how:** Playwright at 1440 px, light and dark: table width 1588 to 1454 px; scrolled fully right, the name column stays pinned with the switches beside it; screenshots looked at.
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes. The table still scrolls sideways at 1440 px; the switches are the reason to keep every column.
