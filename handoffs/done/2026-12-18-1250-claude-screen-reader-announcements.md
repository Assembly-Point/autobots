---
status: done
---
# Screen readers hear live changes (overnight iteration 104)

## Asked
Overnight loop: a Haiku screen-reader audit of all 13 pages (report in the session; scripts in tools/sr104).

## Plan
- [x] One persistent polite region `#sr-say` in index.html and `ui/lib/announce.js`.
- [x] Task changes: `watchTasks` announces finished, failed or needs you, needs approval (one sentence, or counts for a burst), whether or not browser notifications are on.
- [x] Header pill: announce each kind of change (lost, stuck, paused, running, idle), never the first state.
- [x] Pill handles Space as well as Enter (it is role=button).
- [x] `ico()` and the index.html placeholders set aria-hidden: about 120 unnamed "img" nodes on Activity.
- [x] The current breadcrumb is the page's h1, styled as before.
- [x] test/announce.test.ts.

## Decisions
- No aria-live on #banner or the Home status line: both are rebuilt on every render, so a live region there would repeat itself or not speak at all.
- Not done (LOW/MEDIUM, in BACKLOG): Providers leaderboard rows as role=button inside a table, empty grip column header, goal list items not focusable.

## Files touched
ui/index.html, ui/lib/announce.js, ui/lib/task-notify.js, ui/shell/render.js, ui/lib/dom.js, ui/panels/drawer.js, ui/app.css, test/announce.test.ts, CHANGELOG.md, .overnight/*

## Changelog line
Screen readers hear tasks finishing and the connection changing; each page has a heading; icons are silent.

## Retro
- Duration: 40 min.
- Verified how: Playwright: no announcement on load; dropping the stream says "Lost connection…", recovery says "Autobots is idle."; one h1 per page; 0 unnamed SVGs on Home, Projects, Activity; header screenshots on desktop and phone unchanged.
- Wasted time on: setOffline does not cut 127.0.0.1; the stream has to be closed by hand (ES_PROBE).
- Faster next time: reuse tools/sr104/say.mjs.
- Perfect? yes, for this scope.
- Follow-up: none beyond BACKLOG.
