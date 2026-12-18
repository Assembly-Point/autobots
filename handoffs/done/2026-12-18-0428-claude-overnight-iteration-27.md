---
status: done
---
# Overnight loop, iteration 27: remote tasks open where they run, stale lists say so

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 04:24
- **Finished at:** 2026-12-18 04:29

## Asked
Backlog from iteration 26: open a remote task; stale peer task list.

## Plan
- [x] `feedStale` in src/peers.ts with a test
- [x] "could not refresh this list" in the peer box
- [x] "open on <computer>" link

## Decisions
- Link to the other dashboard rather than loading remote task details here: no new forwarded route, nothing to secure.
- The link shows only for http(s) addresses and online computers.

## Files touched
src/peers.ts, ui/views/peer-tasks.js, test/peers-feed.test.ts, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Remote tasks: open on link; stale lists say so.

## Retro
- Duration: 5 min
- Verified how: new server test with a fake computer; Playwright screenshot.
- Wasted time on: nothing notable.
- Faster next time: n/a
- Perfect? yes
- Follow-up: none
