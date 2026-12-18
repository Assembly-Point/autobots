---
status: done
---
# Overnight loop, iteration 21: coming back after a week

- **Agent:** claude (Opus 5.5), journeys by a Haiku subagent
- **Asked at:** 2026-12-18 03:50
- **Finished at:** 2026-12-18 03:55

## Asked
Story round: returning user and phone user journeys.

## Plan
- [x] Home status line counts blocked tasks
- [x] Ideas link counts Under review
- [x] Branches link on Home
- [x] Retry all skips tasks whose project is gone

## Decisions
- The skip notice is informational, not an error: nothing failed.
- The away card's "since you left" list needs a new filter; left in the backlog.

## Files touched
ui/views/home.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Home counts what needs you, Ideas count, Branches link, Retry all skips gone projects.

## Retro
- Duration: 10 min
- Verified how: Playwright with injected state, desktop and phone.
- Wasted time on: the sandbox runner is paused, so the injected state also had to unpause.
- Faster next time: set computer.paused=false when injecting Home state.
- Perfect? yes
- Follow-up: none
