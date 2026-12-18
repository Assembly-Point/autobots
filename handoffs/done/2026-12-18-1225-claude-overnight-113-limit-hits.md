---
status: done
---
# Overnight 113: a night-long usage cap no longer blocks the first task

## Asked
Overnight loop (Alex). A Haiku audit of "engines out of quota overnight" found that the first queued task gets blocked by a real usage cap.

## Plan
- [x] Confirm in src/runner.ts: limitHits grows by one per 30-minute hold, never resets, blocks after 7
- [x] Pure rule in src/limithits.ts: count a hit only when the engine worked for something else since the task's last hit; block after 6 counted hits or a day
- [x] Clear the run on any normal outcome, on retry and on Retry with
- [x] Own reason for the day-long case, still routed to "Retry with" (src/needs.ts), fr/es key
- [x] Tests: test/limithits.test.ts (night-long cap, task that trips the detector, day ceiling, reset), test/needs.test.ts

## Decisions
- "The engine worked since" is the proof a cap is not engine-wide; it needs no account data, which may be stale.
- The day ceiling keeps a lone task whose output looks like a limit from retrying forever.

## Files touched
src/limithits.ts, src/runner.ts, src/types.ts, src/needs.ts, test/limithits.test.ts, test/needs.test.ts, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
Usage limits: the first task in line waits out a night-long cap instead of being blocked.

## Retro
- Duration: about 30 min.
- Verified how: new unit tests replay 10 h and 25 h of holds; typecheck, lint, full suite 1031 pass / 0 fail. Not run against a real capped engine.
- Perfect? yes
- Follow-up: header pill and bulk engine move, in .overnight/BACKLOG.md.
