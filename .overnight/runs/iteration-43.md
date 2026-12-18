# Iteration 43

1. **Inspected:** the Home command box (route, intake, questions, picker) and the Go to palette, through a Haiku keyboard-only story; each finding checked in the code.
2. **Discovered:** the "Queued" notice did not name the project; a queue-as-written with no model was silent; no length cap on intake; Enter during input-method composition sent; Go to cut results at 12 without saying so and left two labels in English.
3. **Changed:** all of the above.
4. **Why:** the box is the fastest way in; a wrong project or an unprepared task must be visible at once.
5. **Files:** `src/brain.ts`, `src/routes/tasks.ts`, `ui/shell/command.js`, `ui/shell/palette.js`, catalogs, two tests.
6. **Tests:** full suite 929 (928 pass, 1 todo, 0 fail), lint 587 files 0 errors, typecheck clean.
7. **Verification:** Playwright with intercepted route and intake: "Queued as written in notes-api: no model is connected, so it was not prepared" with Open, and the French equivalent; Go to shows "12 of 130 · Keep typing to narrow it." ("12 sur 130 · Continuez à taper pour préciser.").
8. **Compared to baseline:** 855 tests at the start, 929 now.
9. **Regressions:** none seen.
10. **Remaining:** picker focus; route failure wording; Providers nested button; Home attention caps; approve step for ideas (Alex's call).
11. **Next:** picker focus and route failure wording, then the Providers summary.
