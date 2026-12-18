# Iteration 39

1. **Inspected:** the task panel (Changes, output, actions) and Goals, through a Haiku story (Hugo reviews a delivered task); each finding checked in the code. OVERNIGHT_REPORT.md refreshed through iteration 38.
2. **Discovered:** goals reading "Done" with errored or empty plans; goal progress lost to history pruning; a Changes error with no retry; output polled forever on finished tasks; missing French strings; large diffs built up front; a panel rebuilt on every frame.
3. **Changed:** the first five and the strings.
4. **Why:** a goal that says done when nothing happened, or that loses its progress, is the opposite of trustworthy; the polling was 30 KB every 1.5 s for nothing.
5. **Files:** `src/views.ts`, `src/store.ts`, `ui/components.js`, `ui/views/task-diff.js`, `ui/panels/drawer.js`, catalogs, two tests.
6. **Tests:** full suite 928 (927 pass, 1 todo, 0 fail), lint 579 files 0 errors, typecheck clean.
7. **Verification:** Playwright with injected goals and intercepted diff and log requests: the errored goal reads "Needs you"; a 500 on the diff shows Try again, which loads "1 file · +3 −1"; 0 log requests in 6 s on a delivered task.
8. **Compared to baseline:** 855 tests at the start, 928 now.
9. **Regressions:** none seen.
10. **Remaining:** lazy diff rendering; panel rebuilds; Home attention caps; approve step for ideas (Alex's call).
11. **Next:** morning email to Alex, then the panel rebuild.
