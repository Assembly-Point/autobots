---
status: done
---
# Overnight loop, iteration 37: stuck tasks on the rows

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 07:20
- **Finished at:** 2026-12-18 07:40

## Asked
Follow-up from iteration 36: a task stuck for days spun like a fresh one, while the watchdog already knew.

## Plan
- [x] `stuckTasks()` in `src/watchdog.ts` (stalled, queued-long, running with no attempt) with the duration (test)
- [x] The state frame carries `stuck` by task id
- [x] Task rows: "No progress for 9d 0h" / "Waiting for 3d 0h" / "Nothing in progress" in red; no spinner or shimmer when stalled
- [x] fr/es strings; Playwright with injected state at 1400 and 390 px; /api/state still 7 to 8 ms

## Decisions
- Kept "9d 0h" rather than "9d": a bare "{0}d" catalog pattern would also match words ending in d.

## Files touched
`src/watchdog.ts`, `src/server.ts`, `test/watchdog.test.ts`, `ui/components.js`, `ui/lib/format.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Stuck tasks say "No progress for…" or "Waiting for…" and stop spinning.

## Retro
- Duration: 20 min. Verified how: unit test, Playwright, state timing.
- Wasted time on: a "{0}d" pattern that would have translated words ending in d: caught before commit.
- Faster next time: check `weak` pattern rules before adding a short catalog pattern. Perfect? yes. Follow-up: none.
