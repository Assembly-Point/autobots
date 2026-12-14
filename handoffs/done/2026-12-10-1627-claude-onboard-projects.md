---
status: done
---

# Show detected projects after onboarding
- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-10 16:27

## Asked
After terminal setup completes, list each detected project with its path and AI tool, or next steps when none is found.

## Plan
- [x] `printProjects` after the closing checklist
- [x] tests, changelog line

## Decisions
- "AI tool" is the first ready engine in the project's own order, the one its next task would use.
- Lives in `src/onboard-cli.ts`, where `cli.ts` delegates onboarding, so `npm start`'s first run shows it too.

## Files touched
- `src/onboard-cli.ts`, `src/runner.ts`, `test/firstrun.test.ts`, `CHANGELOG.md`

## Changelog line
Terminal setup ends with the list of detected projects, each with its path and the AI tool that will work on it, or what to do next when none is found.

## Retro
- **Verified how:** tests (test/firstrun.test.ts), typecheck, lint
- **Follow-up:** none
