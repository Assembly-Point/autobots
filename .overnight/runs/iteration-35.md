# Iteration 35

1. **Inspected:** Settings (import, About, Setup) and the New task dialog with its route, by two Haiku auditors reading the code, then checked by hand.
2. **Discovered:** a double queue after Esc and resubmit; Ctrl+Enter with no project; English server errors shown raw; no length cap; a replaced draft with no way back; titles cut inside an emoji; import of a wrong file showing a parser error; a second import doubling saved prompts; counts of 0 reported as imported; About stuck on its skeleton after a failed read.
3. **Changed:** all of the above (see BACKLOG iteration 35).
4. **Why:** each one loses work, duplicates work, or leaves the user without a next step.
5. **Files:** `ui/dialogs/new-task.js`, `ui/views/settings.js`, `src/routes/tasks.ts`, `src/settingsfile.ts`, `src/util.ts`, three test files, fr/es catalogs.
6. **Tests:** full suite 924 (923 pass, 1 todo, 0 fail), lint 570 files 0 errors, typecheck clean. New: `too_long` route test, emoji title test, count import test.
7. **Verification:** Playwright on the sandbox with the POST held 800 ms: 2 submits gave 1 request, the textarea was read-only while out, the refusal toast read "That project is no longer here. Pick another one.", Undo restored the draft, a bad import file gave the plain message, About showed Try again and recovered.
8. **Compared to baseline:** 855 tests at the start of the night, 924 now.
9. **Regressions:** none seen.
10. **Remaining:** approve step for ideas (Alex's call); raw git error text on Branches (low).
11. **Next:** a story round on returning after a week away (stale tasks, old drafts, outdated projects).
