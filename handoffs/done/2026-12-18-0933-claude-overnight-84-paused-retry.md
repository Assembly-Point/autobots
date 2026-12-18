---
status: done
---
# Overnight 84: honest task status while paused

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:30 (local)
- **Finished at:** 2026-12-18 09:45

## Asked
Overnight loop iteration 84, from a Haiku audit of a returning user (left it running overnight, opens it in the morning).

## Plan
- [x] Paused runner: retrying tasks say "Retry on resume", not "Retrying" (nothing retries while paused)
- [x] Paused runner: no red "Waiting for 6h" queued-too-long alarm on queued tasks
- [x] "last try X ago" moved from a "(...)" after the error text to the meta line (it wrapped and split the parenthesis)
- [x] New task dialog focus: `showModal()` already makes the page inert; nothing to fix
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- The watchdog still flags running tasks with no progress while paused: those are real.

## Files touched
- `ui/state.js`, `ui/components.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
While autobots is paused, tasks whose engine kept failing say "Retry on resume" instead of "Retrying", and no longer show a red "Waiting for" alarm. The time of the last try sits with the other details instead of breaking the error text.

## Retro
- **Duration:** about 15 minutes.
- **Verified how:** Playwright on the paused sandbox, Tasks at 1366 and 390 wide: 5 rows say "Retry on resume", none "Retrying"; row screenshots looked at.
- **Wasted time on:** nothing (first layout with " · " still wrapped badly; redone).
- **Faster next time:** put extra facts in the meta line from the start.
- **Perfect?** yes.
