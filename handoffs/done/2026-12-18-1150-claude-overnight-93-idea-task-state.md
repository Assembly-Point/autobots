---
status: done
---
# Overnight 93: picked ideas show their task's state

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:50 (local)
- **Finished at:** 2026-12-18 12:05

## Asked
Overnight loop iteration 93, backlog item "picked ideas do not show their task's queue place".

## Plan
- [x] `ideaBadge` on Ideas: a picked idea with a task shows the task's badge (`taskBadge`), plus its place in the run order from `S.upNext` when queued
- [x] Falls back to "Picked" when the task is gone
- [x] Checked: inbox tasks already show their source label (the audit's example was a manual task)
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- "#3 in line" rather than "3 in line" or ordinals: reads well and translates as a pattern.

## Files touched
- `ui/views/ideas.js`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
A picked idea now shows what became of its task: queued with its place in line ("next in line", "#3 in line"), running, merged, blocked or cancelled, instead of always "Picked".

## Retro
- **Duration:** about 15 minutes.
- **Verified how:** Playwright with picked ideas injected and linked to real sandbox tasks: "Retry on resume · next in line", "#3 in line", "Cancelled", and "Picked" for a missing task; French "prochaine", "nº 3 dans la file"; screenshot looked at.
- **Wasted time on:** nothing.
- **Faster next time:** read an idea's full shape (`opinions`) before mocking it.
- **Perfect?** yes.
