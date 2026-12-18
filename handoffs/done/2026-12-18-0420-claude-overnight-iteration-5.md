---
status: done
---
# Overnight loop, iteration 5: panel focus, Ask AI fallback, Providers order

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:50
- **Finished at:** 2026-12-18 04:20

## Asked
Next items from `.overnight/BACKLOG.md`.

## Plan
- [x] task panel focus in and back out
- [x] Ask AI fallback to the runner's record
- [x] Providers order once one works; peer button freed on error; Enter while answering
- [x] engine error cap 160 → 400
- [x] changelog line; checks; Playwright

## Decisions
- "Pause project" not built: the Run tasks switch already does it.
- Connected providers first only when one is working: the built-in local servers always count as connected.

## Files touched
- `ui/panels/drawer.js`, `ui/index.html`, `ui/app.css`, `ui/panels/task-chat.js`, `ui/panels/ask.js`, `ui/views/providers.js`, `ui/views/peer-tasks.js`, `src/attempt.ts`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`

## Changelog line
The task panel works from the keyboard, and Ask AI still tells you why a task is stuck when no model answers.

## Retro
- **Duration:** ~30 min.
- **Verified how:** Playwright (focus, fallback), tests, lint, typecheck.
- **Wasted time on:** nothing.
- **Faster next time:** n/a.
- **Perfect?** no: the Providers order with a working provider was not seen in a browser.
- **Follow-up:** look at Providers once a provider works on a real install.
