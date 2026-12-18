# Iteration 44

1. **Inspected:** the command box's project picker and questions card, by keyboard, with Playwright and intercepted requests.
2. **Discovered:** every live update called the box's paint, which rebuilt the questions card: an answer being typed was wiped and focus lost whenever the runner sent news. The picker and questions never took focus; Enter with the picker open did nothing; a failed project check read as an unclear sentence.
3. **Changed:** the card is drawn once per question set or pick; focus goes to the first answer or suggestion; Esc cancels; Enter with the picker open re-checks the text; the failure has its own sentence.
4. **Why:** losing typed answers is losing work; the rest is what a keyboard user needs to get through the box without the mouse.
5. **Files:** `ui/shell/command.js`, catalogs.
6. **Tests:** full suite 929 (928 pass, 1 todo, 0 fail), lint 589 files 0 errors, typecheck clean.
7. **Verification:** Playwright: an answer typed, then a forced `render(true)`: the answer stays and keeps focus; route aborted gives "Could not check which project this is."; Esc hides the card and returns to the text; Enter again calls the route again.
8. **Compared to baseline:** 855 tests at the start, 929 now.
9. **Regressions:** none seen.
10. **Remaining:** Providers nested button; Home attention caps; projection label; price list date; approve step for ideas (Alex's call).
11. **Next:** check other views for the same "live update rebuilds what you are typing in" pattern.
