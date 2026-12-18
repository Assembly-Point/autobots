---
status: done
---
# Overnight loop, iteration 20: Ask AI keeps your place, Agents grouping in the link

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:45
- **Finished at:** 2026-12-18 03:50

## Asked
Backlog from the ninth audit: Ask AI scroll jump, view state in the address.

## Plan
- [x] Keep scroll position on a same-chat repaint
- [x] Agents grouping in the link (`?by=`)

## Decisions
- New messages still scroll to the bottom: only an identical repaint keeps the position.
- The link wins over the remembered (localStorage) choice; the remembered choice still applies to a bare `#team`.

## Files touched
ui/views/ide.js, ui/views/team.js, ui/lib/listurl.js, test/listurl.test.ts, .overnight/*

## Changelog line
Ask AI keeps your place; Agents grouping in the link.

## Retro
- Duration: 10 min
- Verified how: Playwright with an intercepted busy chat, listurl test.
- Wasted time on: nothing notable.
- Faster next time: n/a
- Perfect? yes
- Follow-up: none
