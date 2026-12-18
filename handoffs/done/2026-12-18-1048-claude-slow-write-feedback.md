---
status: done
---
# Slow writes show progress (overnight iteration 98)

## Asked
Overnight loop backlog (iter 94 QA): a hanging write (Pause, row Cancel) showed no progress for 10 s.

## Plan
- [x] Find why the busy bar never showed: `api.js` toggles `#busy`, but no `#busy` element exists in `ui/index.html`.
- [x] Restore the bar: `<div id="busy">` at the bottom of the header, accent slide, still bar with reduced motion.
- [x] `slowNotice()` in `ui/lib/dialog.js`: one "Still waiting for Autobots to answer…" toast after 3 s, used by `act()` and `taskAction()`.
- [x] fr and es keys, changelog line.

## Decisions
- Opt-in per write (act, taskAction), not in `api()`: AI drafts and other long requests are slow on purpose.
- No timeout on writes: a long merge is legitimate, and aborting could hide a write that did land.

## Files touched
ui/index.html, ui/app.css, ui/lib/dialog.js, ui/components.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
A thin bar under the header shows again while autobots is answering; slow clicks say they are still waiting.

## Retro
- Duration: 25 min.
- Verified how: Playwright with faked 10 s hanging Pause and row Cancel: the notice is up at 4 s, the error replaces it at 10 s. Bar seen in a screenshot; idle polling on Home, Projects, Activity and Tasks never turned it on in 20 s each.
- Wasted time on: nothing.
- Faster next time: grep that an element a script targets exists.
- Perfect? yes.
- Follow-up: none.
