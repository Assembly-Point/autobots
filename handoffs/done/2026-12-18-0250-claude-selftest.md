---
status: done
---
# autobots selftest: a throwaway instance driven end to end

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 01:41 (second PR of the command center ask)
- **Finished at:** 2026-12-18 03:05

## Asked
Self-testing infrastructure for the command center: prove autobots starts, schedules, saves and stops, without
touching real data.

## Plan
- [x] `src/selftest.ts`: temp home + one git project + free port + paused state; child `cli.ts up`; checks over the API
- [x] `autobots selftest [--keep]` in `src/cc-cli.ts`
- [x] `test/selftest.test.ts` runs it for real (about 8 s)
- [x] docs/command-center.md, docs/cli-and-api.md, changelog

## Decisions
- Paused through state.json, not `concurrency: 0` (config clamps concurrency to at least 1).
- The child gets empty AUTOBOTS_PUBLISH_URL/TOKEN, NOTIFY_WEBHOOK and TOKEN so a developer's .env cannot publish the sandbox.
- On Windows (no SIGTERM) it waits 1.5 s for the debounced state write before the hard kill.

## Files touched
- `src/selftest.ts`, `src/cc-cli.ts`, `test/selftest.test.ts`, `docs/command-center.md`, `docs/cli-and-api.md`, `CHANGELOG.md`

## Changelog line
`autobots selftest` starts a throwaway copy of autobots ... (CHANGELOG.md 2026-12-18).

## Retro
- **Duration:** about 25 minutes.
- **Verified how:** `node src/cli.ts selftest` (10 checks pass, 7 s), test/selftest.test.ts, typecheck, lint.
- **Wasted time on:** nothing.
- **Faster next time:** n/a.
- **Perfect?** no: not run on Windows by hand; CI's windows-latest job covers it.
- **Follow-up:** none.
