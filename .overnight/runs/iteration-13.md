# Iteration 13: polite requests are work (2026-12-18, 05:15-05:30 Québec time)

1. **Inspected:** how the top box decides between Ask AI and queueing work.
2. **Discovered:** anything ending in "?" or opening with can/could/would went to Ask AI, so "Can you add a dark mode?" got a chat answer instead of a task.
3. **Changed:** `ui/lib/cmdmode.js` (moved out of `command.js` so it can be tested): "can/could/would/will you (please) <change verb>" and "please <change verb>" are work.
4. **Why:** a polite first request from a new user should not silently become a chat.
5. **Files:** `ui/lib/cmdmode.js` (new), `ui/shell/command.js`, `test/cmdmode.test.ts` (new).
6. **Tests:** cmdmode 3/3, lint, typecheck; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** one more misroute closed.
9. **Regressions:** none seen; questions still route to Ask AI.
10. **Remaining:** jargon tags, score formula on touch, double heading on phone Projects, server error classification.
11. **Next:** merge #106, ship 11 to 13, then a seventh audit from a different angle (error recovery and offline).
