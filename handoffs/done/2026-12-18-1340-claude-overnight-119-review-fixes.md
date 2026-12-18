---
status: done
---
# Overnight 119: fixes from a review of the night's code

## Asked
Overnight loop (Alex). Independent Haiku review of the diff a2ec8a4..HEAD (PRs #169 to #174).

## Plan
- [x] Sign-in holds no longer mark the engine as working or clear the task's limit run (src/runner.ts)
- [x] Weekly caps: count a hit when the attempt ran 2+ minutes; ceiling 8 days (src/limithits.ts); tests replay six days of holds
- [x] Engine errors do not prove an engine works
- [x] Focus stays in the task panel after See the changes (ui/dialogs/task-detail.js)

## Decisions
- Run time is the signal: a capped CLI refuses within seconds, a task whose own output trips the detector has worked for minutes.

## Files touched
src/limithits.ts, src/runner.ts, src/needs.ts, test/limithits.test.ts, test/needs.test.ts, ui/dialogs/task-detail.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
Usage limits: weekly caps are waited out; sign-in holds do not count as a working engine.

## Retro
- Duration: about 20 min.
- Verified how: limithits and needs tests (14 pass), typecheck, lint, full suite; Playwright check that focus is in the panel after See the changes.
- Wasted time on: nothing; the review found what my own tests missed (login holds share limitUntil).
- Faster next time: list every producer of a field (limitUntil) before branching on it.
- Perfect? yes
- Follow-up: two LOW items in BACKLOG.
