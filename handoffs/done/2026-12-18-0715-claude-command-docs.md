---
status: done
---
# Command center: edge-case tests and docs

- **Agent:** claude (Haiku 5.5), overnight thread for Alex
- **Asked:** the coordinator's idle task: edge-case tests, clearer help, documentation. Small PRs only; no runner-to-queue dispatch.

## Plan
- [x] Edge-case CLI tests: attempt budget bounds, lease bounds, flags without values, unnamed build, empty insights, help coverage
- [x] `docs/command-center.md`: storage, queue, status, builds, diagnostics, MCP tools, what is not connected yet
- [x] Link from `docs/README.md`
- [x] Tests (57 command tests), typecheck and lint pass
- [ ] changelog: none, not user-visible

## Decisions
- The CLI refuses a zero attempt budget rather than clamping it; the queue API still clamps to one, which the test pins.

## Files touched
- `test/command-cli.test.ts`, `docs/command-center.md`, `docs/README.md`

## Changelog line
none: not user-visible in the product app.

## Retro
- **Duration:** about 15 minutes.
- **Verified how:** tests (57 command tests), typecheck, lint. The docs were checked against the code by reading the CLI's behaviour; not rendered.
- **Wasted time on:** one test assumed clamping at the CLI; the code refuses instead. Fixed the test to match the code.
- **Faster next time:** read the flag parser before writing a flag test.
- **Perfect?** no. The docs were not rendered or reviewed by a person.
- **Follow-up:** none.
