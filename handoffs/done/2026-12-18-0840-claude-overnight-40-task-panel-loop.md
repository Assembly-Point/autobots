---
status: done
---
# Overnight loop, iteration 40: task panel redraw loop

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:40
- **Finished at:** 2026-12-18 09:00

## Asked
Follow-up from iteration 39: Playwright clicks in the task panel kept missing because the panel was rebuilt constantly.

## Plan
- [x] Found the cause: a `<details>` drawn already open fires "toggle"; the Changes fold redrew the panel on it, which fired it again. Measured 4,224 rebuilds in 3 s with Changes open; now 2 (open, diff loaded)
- [x] Live updates redraw the panel only when what it shows changed
- [x] A file's patch is built when its fold opens, 2,000 lines first with "Show all N lines"
- [x] Playwright: rebuild count, 5,000-line patch (0 lines built before opening, 2,000, then 5,000)

## Decisions
- The guard compares the task, its project, the engines, hosted mode and the page; explicit redraws (busy buttons, Changes, chat) are unchanged.

## Files touched
`ui/panels/drawer.js`, `ui/shell/render.js`, `ui/views/task-diff.js`, fr/es catalogs, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
The task panel no longer redraws itself in a loop while Changes is open; big changes open fast.

## Retro
- Duration: 20 min. Verified how: MutationObserver counts in Playwright.
- Wasted time on: none; iteration 39's "Playwright click detached" note was the lead.
- Faster next time: count DOM rebuilds whenever clicks detach. Perfect? yes.
