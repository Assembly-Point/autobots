---
status: done
---
# Overnight loop, iteration 19: Agents, Carte, Ask AI

- **Agent:** claude (Opus 5.5), audit by a Haiku subagent
- **Asked at:** 2026-12-18 03:40
- **Finished at:** 2026-12-18 03:50

## Asked
Ninth audit round: Agents, Carte, Ask AI.

## Plan
- [x] Report rows by keyboard
- [x] Ask AI refresh after a turn, backends error notice, plural
- [x] Carte totals current, error answers handled

## Decisions
- Medium-risk findings (Carte drag nodes, Ask AI scroll, view state in the address) left in the backlog for their own iteration.

## Files touched
ui/views/team.js, ui/views/ide.js, ui/views/carte.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Agents reports by keyboard, Ask AI refresh, Carte totals current.

## Retro
- Duration: 15 min
- Verified how: Playwright with intercepted graph answers; Ask AI by code review.
- Wasted time on: a hidden (collapsed) report row in the test.
- Faster next time: open collapsed sections first in tests.
- Perfect? no (Ask AI refresh not exercised live)
- Follow-up: watch an Ask AI turn on a real computer and check Changes updates.
