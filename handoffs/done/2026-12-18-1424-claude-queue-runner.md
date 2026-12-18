---
status: done
---
# Queue runner intake

Asked: runner takes jobs from the command queue behind AUTOBOTS_QUEUE_RUNNER=1 (defaults chosen by coordinator).

Plan
- [x] queue jobs carry an optional taskId (queue add --task <id>)
- [x] src/queue-intake.ts: claim, start an inbox task, cancel jobs that cannot run
- [x] runner tick calls intake after the pause check, only when the flag is 1
- [x] tests: test/queue-intake.test.ts; full npm test and lint pass

Decisions
- Permanent problems (no task id, unknown or cancelled task) cancel the job; retrying cannot fix them.
- Intake never runs while the project is paused.

Files touched: src/queue-intake.ts, src/command/queue.ts, src/command/cli.ts, src/runner.ts, test/queue-intake.test.ts, test/command-insights.test.ts, test/command-liveness.test.ts, CHANGELOG.md

Retro: Verified by typecheck, full npm test (1004 pass, 0 fail), lint. Not run against a live runner.
