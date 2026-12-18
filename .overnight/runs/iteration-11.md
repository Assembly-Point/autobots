# Iteration 11: what the status lines say (2026-12-18, 04:25-05:00 Québec time)

1. **Inspected:** Ideas page and a new user's first hour on a phone (Haiku auditor, findings checked in code and on screen).
2. **Discovered:** status lines that promised work that could not start (approval waits, paused projects); counts explained only by hover; an Ideas wait that never ends; a cropped count in the Projects toolbar (found while looking at screenshots).
3. **Changed:** `statusLine` counts approval waits apart and takes the project's pause; Resume button on the project page; phone counts in words; Ideas notice; toolbar count never shrinks under its text.
4. **Why:** a status that says "starting" while nothing can start is the most misleading line in the app.
5. **Files:** `ui/views/home.js`, `ui/views/project.js`, `ui/views/ideas.js`, `ui/components.js` (`showTasks` takes a project), `ui/app.css`, i18n.
6. **Tests:** lint, typecheck, i18n; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** 5 more issues closed; 0 console errors.
9. **Regressions:** none seen. Side fix: a flaky Windows selftest wait (pushed on PR #106).
10. **Remaining:** command box routing, Ideas URL state, jargon tags, score formula on touch, double heading on phone Projects.
11. **Next:** Ideas URL state and the phone Projects heading; then the command box routing with sentence tests.
