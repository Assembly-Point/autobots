# Iteration 41

1. **Inspected:** 16 pages and an open task panel, idle for 6 s each on the paused sandbox: DOM nodes added and requests sent (`idle.mjs`, in the QA kit outside the repo).
2. **Discovered:** the clock that keeps "3m ago" current rewrote every label every second, changed or not; on Activity (120 events) that was 820 nodes in 6 s, each passed through the translator's MutationObserver.
3. **Changed:** a label is rewritten only when its English text changes; the span remembers what was written, so a translated label is left alone.
4. **Why:** wasted work on every page, most on the busiest ones, and battery on laptops left open on the dashboard.
5. **Files:** `ui/lib/format.js`.
6. **Tests:** full suite 928 (927 pass, 1 todo, 0 fail), lint 583 files 0 errors, typecheck clean.
7. **Verification:** idle scan before and after (Activity 820 → 63, Branches 263 → 29, Home 47 → 17, task panel 77 → 19); French labels still translated and an elapsed timer still ticks.
8. **Compared to baseline:** 855 tests at the start, 928 now.
9. **Regressions:** none seen.
10. **Remaining:** Home attention caps; projection label; price list date; approve step for ideas (Alex's call).
11. **Next:** a fresh audit round (keyboard and screen reader pass on the newest UI).
