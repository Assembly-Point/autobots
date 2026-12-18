# Iteration 40

1. **Inspected:** why clicks in the task panel detached (iteration 39 QA), with a MutationObserver on the panel.
2. **Discovered:** with Changes open, the panel rebuilt itself 4,224 times in 3 s. A `<details>` created already open fires "toggle"; the Changes fold's handler redrew the panel, which created it open again. Also: every live update rebuilt the panel, and every diff line was built up front.
3. **Changed:** the toggle handler acts only on a real change; live updates redraw the panel only when its inputs changed; patches are built when their fold opens, 2,000 lines first with "Show all N lines".
4. **Why:** a busy loop for as long as Changes is open costs CPU and battery and makes buttons miss clicks.
5. **Files:** `ui/panels/drawer.js`, `ui/shell/render.js`, `ui/views/task-diff.js`, catalogs.
6. **Tests:** full suite 928 (927 pass, 1 todo, 0 fail), lint 581 files 0 errors, typecheck clean.
7. **Verification:** Playwright: rebuilds in 3 s after opening Changes 4,224 before, 2 after; a 5,000-line patch builds 0 lines until its fold opens, then 2,000, then 5,000 with Show all; no page errors.
8. **Compared to baseline:** 855 tests at the start, 928 now. Measured CPU loop removed.
9. **Regressions:** none seen.
10. **Remaining:** Home attention caps; projection label; price list date; approve step for ideas (Alex's call).
11. **Next:** look for the same "toggle redraw" pattern elsewhere (checked: none re-render), then a fresh audit.
