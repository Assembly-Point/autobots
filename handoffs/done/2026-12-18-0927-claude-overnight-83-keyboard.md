---
status: done
---
# Overnight 83: keyboard focus trap and focusable boards

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:00 (local)
- **Finished at:** 2026-12-18 09:30

## Asked
Overnight loop iteration 83: fix what a keyboard accessibility audit found.

## Plan
- [x] Header status pill: Tab no longer swallowed (`pill.onkeydown` returned false for every key but Enter)
- [x] KPI tiles: same expression-bodied handler, now a block body that also handles Space
- [x] Providers leaderboard rows: focusable, role button, aria-pressed, Enter pins like a click
- [x] Selected Appearance option shows a focus ring beyond its selected border
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Kept the existing document keydown handler for the boards: the rows only needed `tabindex` to join it.
- `team.js` handler changed to a block body for consistency; `h()` uses addEventListener so it was not broken.

## Files touched
- `ui/shell/render.js`, `ui/components.js`, `ui/views/team.js`, `ui/views/providers-overview.js`, `ui/app.css`
- `CHANGELOG.md`, `handoffs/MEMORY.md`

## Changelog line
Keyboard users are no longer stuck on the status pill at the top of every page: Tab moves on again. Providers leaderboard rows can be pinned with Enter, and the selected Appearance option shows a clear focus ring.

## Retro
- **Duration:** about 30 minutes.
- **Verified how:** Playwright in the sandbox: 14 Tabs from Home move past the pill; Enter on a visible board row sets aria-pressed true on every mark of that provider, a second toggle clears it; screenshot of the focused selected theme option.
- **Wasted time on:** flaky tool: first check targeted rows inside the closed "Reliability and usage" section, so Enter looked broken.
- **Faster next time:** filter Playwright locators with `:visible`.
- **Perfect?** yes.
