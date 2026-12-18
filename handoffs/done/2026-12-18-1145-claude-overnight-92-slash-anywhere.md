---
status: done
---
# Overnight 92: "/" searches from any page

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:45 (local)
- **Finished at:** 2026-12-18 11:50

## Asked
Overnight loop iteration 92. The power-user audit found "/" only did something on Tasks.

## Plan
- [x] "/" focuses the page's own visible search box (Tasks, Projects, Ask AI)
- [x] Elsewhere it opens Tasks with the filter focused
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Nothing changes while the New task dialog is open, or when typing in a field (unchanged guards).

## Files touched
- `ui/shell/boot.js`, `CHANGELOG.md`

## Changelog line
Pressing / now works on every page: it focuses the page's own search box, or opens Tasks with its filter ready to type.

## Retro
- **Duration:** about 5 minutes.
- **Verified how:** Playwright at 1440 px: "/" on Home, Activity and Ideas lands in `#tq` on Tasks; on Projects it focuses the Projects filter; on Tasks it stays on Tasks.
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes.
