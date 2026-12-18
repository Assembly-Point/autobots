# Iteration 10: acting on many tasks (2026-12-18, 03:50-04:20 Québec time)

1. **Inspected:** bulk actions on the Tasks tab and Undo toasts under dialogs (found in iteration 9).
2. **Discovered:** Undo in a toast could not be pressed while a modal dialog was open (the page behind is inert); popovers do not help (checked). Cancelling ten queued tasks took ten clicks.
3. **Changed:** toasts go inside the open modal dialog and move back on close. Queued and Blocked lists on Tasks get tick boxes, shift-click ranges, Esc to clear, Cancel N with Undo (retries them), Retry N on Blocked.
4. **Why:** undo over confirm only works if Undo can be pressed; bulk cancel is a common clean-up.
5. **Files:** `ui/lib/dialog.js`, `ui/views/tasks-pick.js` (new), `ui/views/tasks.js`, i18n.
6. **Tests:** lint, typecheck, i18n; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** 2 more user issues closed; 0 console errors.
9. **Regressions:** none seen.
10. **Remaining:** task-detail dialog not in the URL, server error classification, hover-only info on touch, raw engine ids.
11. **Next:** a sixth audit round from a new user's first hour on a phone, and a look at the Ideas page.
