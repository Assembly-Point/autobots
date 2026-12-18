---
status: done
---
# Overnight loop, iteration 2: quieter queue, honest status, no lost prompts

- **Agent:** claude (Opus 5.5), Haiku auditors
- **Asked at:** 2026-12-18 02:00
- **Finished at:** 2026-12-18 02:30

## Asked
Next items from the overnight backlog (`.overnight/BACKLOG.md`).

## Plan
- [x] short engine-wait line on queued rows, Providers link in the banner
- [x] Agents card wording when nothing can start
- [x] empty submit feedback; New task keeps its text
- [x] `POST /api/tasks` error codes and engine check, with a test
- [x] changelog line; checks pass; screenshots looked at

## Decisions
- Kept `400` and the "unknown repo" message for an unknown repo (existing clients and tests read them); only the code changed.
- The New task text is kept in its own localStorage key, because `drafts.js` skips dialogs on purpose.

## Files touched
- `ui/components.js`, `ui/views/home.js`, `ui/views/team.js`, `ui/shell/command.js`, `ui/dialogs/new-task.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `src/routes/tasks.ts`, `test/server.test.ts`, `.overnight/*`

## Changelog line
Queued tasks say "Waiting for an engine" in one line, the Agents card no longer says it is starting a task it cannot start, an empty Send says what is missing, and New task keeps your text if you close it.

## Retro
- **Duration:** ~30 min.
- **Verified how:** server tests, Playwright QA script (5 checks), screenshots desktop and phone.
- **Wasted time on:** other: a false audit finding (project page composer); reverted.
- **Faster next time:** confirm each agent finding on a screenshot first.
- **Perfect?** yes; new fr/es strings written by me.
- **Follow-up:** none.
