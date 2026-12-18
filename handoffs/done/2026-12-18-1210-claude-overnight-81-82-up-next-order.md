---
status: done
---
# Overnight loop, iterations 81 and 82: scout limit wording, what runs next

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:40
- **Finished at:** 2026-12-18 12:10

## Asked
Follow-ups from the iteration 80 audit of Ideas and Team: the daily scout limit read as "a pass is coming shortly", empty tabs were a dead end, and neither page said what runs next.

## Plan
- [x] Ideas at the daily limit: the empty state says when scouts start again; each scout row reads "Held by the daily limit"
- [x] An empty Ideas tab links to a tab that has ideas
- [x] Team: a "N queued" chip opens the queue
- [x] Home "Up next" was sorted by last change. The server now sends `upNext` (queued ids in run order, first 50) from one shared comparator, `runOrder` in `src/util.ts`, which the runner and the command center now use too; Home sorts by it, inbox tasks after
- [x] Server test for the order; command center tests; Playwright: Home order matches the server, Team chip opens `#tasks?f=queued`, limit wording with an injected state

## Files touched
`src/util.ts`, `src/runner.ts`, `src/commandcenter.ts`, `src/server.ts`, `test/server.test.ts`, `ui/views/home.js`, `ui/views/team.js`, `ui/views/ideas.js`, fr/es catalogs, CHANGELOG.md.

## Retro
- Duration: 30 min. Verified how: tests, Playwright, lint, typecheck.
- Perfect? yes. Picked ideas still do not show their task's place in the queue (backlog).
