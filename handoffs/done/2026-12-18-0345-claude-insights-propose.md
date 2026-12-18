---
status: done
---
# insights --propose: recurring failures become one inbox task each

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 01:41 (fourth PR of the command center ask: "propose improvements")
- **Finished at:** 2026-12-18 04:00

## Asked
Let the command center propose improvements from the recurring inefficiencies it finds.

## Plan
- [x] `insights()` returns `proposals` for each check or error that stopped 3+ tasks, with a stable `insight:` key
- [x] POST /api/tasks accepts `inbox: true` and an `insight:` key (other keys are ignored)
- [x] `autobots insights --propose` and the `autobots_propose_fixes` MCP tool
- [x] tests (insights, commandcenter); sandbox run: proposed once, second run says "already proposed"; docs, changelog

## Decisions
- Proposals go to the inbox, never the queue: a human approves self-improvement work.
- Only keys starting with `insight:` are accepted from the API, so callers cannot collide with file/CI task keys.
- The prompt names the failing tasks and forbids skipping, disabling or loosening tests.

## Files touched
- `src/insights.ts`, `src/opstools.ts`, `src/cc-cli.ts`, `src/routes/tasks.ts`, tests, `docs/command-center.md`, `docs/cli-and-api.md`, `CHANGELOG.md`, `handoffs/OPEN.md`

## Changelog line
`autobots insights --propose` turns a check that keeps failing ... (CHANGELOG.md 2026-12-18).

## Retro
- **Duration:** about 25 minutes.
- **Verified how:** unit tests; sandbox server on port 4793 with three tasks failing `npm test`.
- **Wasted time on:** nothing.
- **Faster next time:** n/a.
- **Perfect?** yes for the CLI; the dashboard has no Health card yet (OPEN.md).
- **Follow-up:** dashboard Health card (OPEN.md line of 2026-12-18).
