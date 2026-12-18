---
status: done
---
# Overnight 114 and 115: engines out of quota, said and handled

## Asked
Overnight loop (Alex). Follow-ups from the iteration 113 quota audit: the header said Idle while work waited on capped engines, and moving waiting work to another engine was one task at a time.

## Plan
- [x] Header pill: Waiting (amber) when queued work waits on engines; tooltip with the reason and return time; click opens Providers
- [x] queueStatus gains `kind` (inbox, gone, engines) so the pill ignores the inbox wait (found in the screenshot)
- [x] Tasks selection bar: Move to… lists ready engines and loops retry_with_engine
- [x] Look at it: pill desktop and phone (fr, en); selection bar desktop and phone

## Decisions
- Pill word is "Waiting": "Waiting for an engine" pushed Pause off a 390 px header. Details go in the tooltip and the Home status line.
- Move to… reuses the per-task action (queued: next turn on the engine; blocked: retried on it); no new endpoint.

## Files touched
ui/shell/render.js, ui/views/tasks-pick.js, ui/app.css, src/runner.ts, test/recovery.test.ts, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
Header says Waiting when engines are out; Tasks can move ticked tasks to another engine.

## Retro
- Duration: about 35 min.
- Verified how: recovery.test.ts (kind), typecheck, lint, full suite; Playwright with faked POSTs: two ticked blocked tasks each get retry_with_engine, toast in fr and en; pill text, class and tooltip.
- Wasted time on: the first pill label did not fit a phone header.
- Faster next time: screenshot the phone header for any pill or header text change.
- Perfect? yes
- Follow-up: the same Move to… on Home's "Needs your attention" bar.
