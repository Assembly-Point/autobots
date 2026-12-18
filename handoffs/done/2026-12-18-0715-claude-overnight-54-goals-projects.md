---
status: done
---
# Overnight loop, iteration 54: honest goal status, and Projects shows what needs you

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 07:05
- **Finished at:** 2026-12-18 07:20

## Asked
Fresh Haiku audit of Projects, the project page and goals (7 findings, checked in the code).

## Plan
- [x] A goal is not Done while one of its tasks was cancelled or its merge failed; those are not counted as done either (views test)
- [x] A goal whose planning failed marks its waiting projects as stopped instead of spinning forever, and no longer says "No task was needed."
- [x] Project page: "N of 6 on" no longer counts switches the config file locks off
- [x] Projects table: the Open tasks cell adds "N need you" (blocked tasks) with a link; the filter knows "blocked"
- [-] Not done: goals aimed at one project and a goal cancel (medium, new API), renamed default branch detection (medium, network on a read path), Projects sort and filter in the link (low)

## Files touched
`src/views.ts`, `src/brain.ts`, `ui/components.js`, `ui/views/project.js`, `ui/views/projects/table.js`, `test/views.test.ts`, fr/es catalogs.

## Retro
- Duration: 20 min. Verified how: views tests, lint, typecheck, full suite, Playwright with injected blocked tasks (cell, link, filter).
- Wasted time on: the injected-state script hit the lost-connection screen after 5 s; screenshots now at 2.5 s.
- Perfect? yes.
