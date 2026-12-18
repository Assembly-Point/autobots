---
status: done
---
# Overnight 96: a garbled first reply no longer hangs the dashboard

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 13:00 (local)
- **Finished at:** 2026-12-18 13:15

## Asked
Overnight loop iteration 96. QA (iteration 94) found malformed JSON on the first `/api/state` left the loader at 95% forever.

## Plan
- [x] `readJson` (new `ui/lib/json.js`): empty body is {}, unreadable body on a good answer throws, on a failed answer is ignored
- [x] `api()` uses it, so a bad first reply takes the existing error path, which also opens the live stream
- [x] tests in `test/json.test.ts`
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Own module so it can be tested without a DOM (`api.js` touches `document` at load).

## Files touched
- `ui/lib/json.js`, `ui/lib/api.js`, `test/json.test.ts`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
If the first answer from autobots arrives garbled (a proxy or extension changed it), the dashboard no longer hangs on "Building the dashboard": it says what happened and loads as soon as live updates arrive.

## Retro
- **Duration:** about 15 minutes.
- **Verified how:** json tests (3 pass); QA script `t4.mjs` with a truncated `/api/state` body: the page renders Home from the live stream, no page errors (before: stuck at 95% with "Cannot read properties of undefined").
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes.
