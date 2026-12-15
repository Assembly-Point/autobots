---
status: done
---
# Launch quietly, go easy on local models
- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-15 10:50 (local)
- **Finished at:** 2026-12-15 11:25

## Asked
Autobots slows the computer when it launches: no thinking, dreaming or ideas unless told to. Local models are still welcome, but must not take all the resources.

## Plan
- [x] scouts off at every launch, orchestrator pass off by default
- [x] blocked scout tasks are not retried while scouting is off
- [x] local models only under 50% CPU and 75% memory; give up instead of going ahead
- [x] changelog line, docs, tests

## Decisions
- Scouting resets to off in `Runner.start()`, not only in the default: saved state said on.
- Local models stay enabled. A call that cannot start within `maxWaitMinutes` moves to the next provider and counts no failure.
- The lag itself came mostly from vvd-photo-metadata CI: 6 runners on this PC, 5 of them each loading qwen2.5-vl-7b. Runs cancelled with the owner's OK.

## Files touched
- `src/runner.ts`, `src/store.ts`, `src/types.ts`, `src/config.ts`, `src/providers/localgate.ts`, `src/providers/registry.ts`
- `test/launch-quiet.test.ts`, `test/localgate.test.ts`, docs, `CHANGELOG.md`

## Changelog line
Two lines under 2026-12-15.

## Retro
- **Verified how:** full test suite, typecheck, lint, one render of the Ideas tab on a throwaway home.
- **Wasted time on:** other: the load was blamed on autobots, the process tree showed CI.
- **Faster next time:** trace parent processes of the model server first.
- **Perfect?** no: blocked CI and task-file tasks are still retried at launch.
- **Follow-up:** see `OPEN.md`.
