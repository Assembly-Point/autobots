---
status: done
---
# Overnight loop, iteration 45: filters keep focus during live updates

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:00
- **Finished at:** 2026-12-18 11:35

## Asked
Check every view for the problem fixed in iteration 44: a live update that wipes or unfocuses what you are typing.

## Plan
- [x] Scan: type in every visible field of every view, force a redraw, check value and focus (`typing.mjs`)
- [x] Projects filter (type=search) lost focus on each live update: the rebuild only refocused boxes that keep a draft
- [x] Tasks filter (no type attribute) lost focus: the restore selector missed attribute-less inputs
- [x] Search and filter boxes now get focus and cursor back by name; the Tasks filter is a search box with no saved draft (its text is in the URL)
- [x] Re-scan: every view ok (the home goal box is hidden behind the open drawer in the scan, not a bug)

## Files touched
`ui/shell/render.js`, `ui/lib/drafts.js`, `ui/views/tasks.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Typing in the Tasks or Projects filter no longer loses the cursor when tasks update live.

## Retro
- Duration: 35 min. Verified how: Playwright typing scan over 16 views, lint, typecheck, full tests (929, 0 fail).
- Wasted time on: none.
- Perfect? yes.
