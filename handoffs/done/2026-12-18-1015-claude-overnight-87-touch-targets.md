---
status: done
---
# Overnight 87: finger-sized tap areas on touch screens

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 10:15 (local)
- **Finished at:** 2026-12-18 10:45

## Asked
Overnight loop iteration 87. The morning audit measured many phone controls under 32px tall.

## Plan
- [x] Scan (Playwright, touch phone 390 px, 10 pages) that measures what a finger can hit with elementFromPoint, not the box: 132 targets under 32px
- [x] `@media (pointer: coarse)` at the end of `ui/app.css`: an invisible `::after` overlay on small inline controls, so rows do not reflow
- [x] `.repo` tags: `overflow: clip` + `overflow-clip-margin` keeps the ellipsis and lets the overlay reach out
- [x] dropdowns 36px, checkboxes 24px
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- The rule sits last in the file: `.th-btn` and `.p-exp` use `all: unset`, which reset `position: relative` and let one header's overlay cover the others. The scan caught it.
- Growing tags to 32px made wrapped task titles look heavy; reverted in favour of the overlay.

## Files touched
- `ui/app.css`, `CHANGELOG.md`

## Changelog line
On phones and tablets, small controls are easier to tap: project tags, switches, sort headers, inline links, chart legends and dropdowns now take a finger-sized tap without changing how the page looks.

## Retro
- **Duration:** about 30 minutes.
- **Verified how:** tap scan 132 to 4 (the 4 are table checkboxes, now 24px); tapping the "Project" header sorts by name; Tasks and Projects phone screenshots looked at.
- **Wasted time on:** flaky tool: the loading splash and horizontally scrolled tables fooled the first scans.
- **Faster next time:** wait for `.splash` to detach and centre elements both ways before probing.
- **Perfect?** yes. Checkboxes stay at 24px (WCAG minimum), not 32.
