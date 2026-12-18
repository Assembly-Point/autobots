---
status: done
---
# Overnight loop, iteration 68: old goals stop growing state.json

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:03
- **Finished at:** 2026-12-18 08:08

## Asked
Iteration 66 audit: goals were never pruned, and each goal keeps its tasks out of the history prune, so both grew without end.

## Plan
- [x] Keep the newest 100 goals plus any still planning, in `Store.prune`
- [x] Test: 120 done goals and one old planning goal give 101, newest first, the planning one kept
- [-] Not done: cap attempts per task (changes what the task history shows; left in the backlog)

## Files touched
`src/store.ts`, `test/store-prune.test.ts`.

## Retro
- Duration: 5 min. Verified how: store-prune tests, typecheck, lint.
- Perfect? yes.
