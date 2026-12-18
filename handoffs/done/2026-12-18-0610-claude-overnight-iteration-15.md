---
status: done
---
# Overnight loop, iteration 15: merge failures, Branches and Activity links

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 06:10
- **Finished at:** 2026-12-18 06:40

## Asked
Close the merge-exception finding; look at Activity and Branches.

## Plan
- [x] Catch in mergeTask, with a unit test
- [x] Branches follows the project you came from
- [x] Branches and Activity filters in the link
- [x] Log line names the retried task

## Decisions
- Branches shares `view.repo` with Tasks and Ideas, like the project page's links already assumed.

## Files touched
src/merge.ts, src/runner.ts, ui/views/branches.js, ui/views/activity.js, ui/lib/listurl.js, test/merge-fail.test.ts, test/listurl.test.ts, .overnight/*

## Changelog line
Merge failures explained; Branches link opens the right project; filters in links.

## Retro
- Duration: 30 min
- Verified how: unit test, Playwright.
- Wasted time on: nothing notable.
- Faster next time: same.
- Perfect? yes
- Follow-up: none
