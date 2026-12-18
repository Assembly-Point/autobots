---
status: done
---
# Command center: diagnose, selftest, insights

- **Agent:** claude (Haiku 5.5), overnight thread for Alex
- **Asked:** the coordinator's follow-up: the safe rest of the list (diagnostics, self-test, recurring-inefficiency detection, suggested tool improvements). Runner-to-queue dispatch stays with Alex.

## Plan
- [x] `diagnose`: node version, git, folder, queue, lock, runner; exits 1 if any fail
- [x] `selftest`: queue, lease expiry, lock, beat, build history, damaged file, in a scratch folder
- [x] `insights`: repeated failing builds, repeated errors (ids, numbers and paths normalised), repeated stalls, slow builds; each with a suggestion
- [x] `command_insights` MCP tool
- [x] Tests (50 command tests); typecheck and lint pass
- [x] CI fix on #89: Windows EBUSY in the codeindex MCP test (cleanup raced the server process)
- [ ] changelog: none, not user-visible

## Decisions
- Insights are rules over the queue and build history, not a model call: cheap, repeatable, testable.
- A slow build needs at least three earlier runs and a 2x median, so one noisy run is not a finding.
- Selftest is in-process and uses a scratch folder, so it never touches real queue data.

## Files touched
- `src/command/{insights,diagnose,selftest,cli,tools}.ts`
- `test/command-insights.test.ts`, `test/command-tools.test.ts`
- `test/codeindex.test.ts` (wait for the server to exit before cleanup)
- `handoffs/done/2026-12-18-0740-claude-command-insights.md`

## Changelog line
none: not user-visible in the product app.

## Retro
- **Duration:** about 25 minutes.
- **Verified how:** tests, typecheck, lint, CLI runs of diagnose, selftest and insights (insights on a temp folder shows a real repeated failure), full suite.
- **Wasted time on:** a branch cut from the wrong commit; fixed by merging the MCP branch in.
- **Faster next time:** check `git log --oneline -1` after every checkout.
- **Perfect?** no. Insight rules are simple and only as good as the history recorded; no MCP tools for diagnose or selftest yet.
- **Follow-up:** none beyond `handoffs/OPEN.md`.
