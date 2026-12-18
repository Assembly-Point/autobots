# Iteration 42

1. **Inspected:** 16 pages plus an open task panel with axe-core 4.14 (WCAG 2 A and AA rules), light and dark (`a11y.mjs`, QA kit outside the repo).
2. **Discovered:** colour contrast failures only, plus one structural rule: light 5 pages (chips and tags, 4.2 to 4.4:1), dark 7 pages (tags 4.46, selected segments 4.07, count in a green button 3.0); Providers rows nest a button in their summary.
3. **Changed:** tints behind chips and tags (light 6%, dark 9%, one `--tint` variable), light status colours 2 to 6% darker, dark accent #4493f8, darker overlay behind counts in primary buttons, theme swatches updated.
4. **Why:** 12 px coloured text on tinted chips is the most common text in lists; under 4.5:1 it is hard to read on many screens.
5. **Files:** `ui/app.css`, `ui/views/settings.js`.
6. **Tests:** full suite 928 (927 pass, 1 todo, 0 fail), lint 585 files 0 errors, typecheck clean.
7. **Verification:** axe re-run: 0 contrast failures in light and dark; screenshots of Home in both themes look the same apart from slightly lighter chip tints.
8. **Compared to baseline:** contrast failures 38 nodes (light) and 25 (dark) at the start of this iteration, 0 now.
9. **Regressions:** none seen.
10. **Remaining:** Providers nested button; Home attention caps; projection label; price list date; approve step for ideas (Alex's call).
11. **Next:** a stray empty circle after task titles in rows (seen in screenshots), then the Providers summary.
