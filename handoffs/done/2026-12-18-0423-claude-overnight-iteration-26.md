---
status: done
---
# Overnight loop, iteration 26: several computers

- **Agent:** claude (Opus 5.5), journeys by a Haiku subagent
- **Asked at:** 2026-12-18 04:17
- **Finished at:** 2026-12-18 04:24

## Asked
Story round: a user with two linked computers.

## Plan
- [x] Counts include linked tasks
- [x] Offline lists read as last known, with last seen
- [x] Plain "Not reachable"
- [x] "delivered in 24h" with a 24 h link; since bar names the date
- [x] "checked", ids to hover, empty project list message

## Decisions
- The since bar now names a date and time ("Only tasks changed after Dec 18, 1:20 AM"), so it fits both the away card and the 24 h link.
- Opening a remote task and the server-side stale feed left for their own iteration (medium risk).

## Files touched
ui/views/peer-tasks.js, ui/views/tasks.js, ui/views/team.js, ui/views/computers.js, ui/dialogs/new-task.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Several computers: counts, last known lists, Not reachable, 24 h link.

## Retro
- Duration: 7 min
- Verified how: Playwright with an injected offline computer; screenshot.
- Wasted time on: the spinner also lives in the status badge, not only the row icon.
- Faster next time: search for every `spin` in a row before calling it fixed.
- Perfect? yes
- Follow-up: none
