# Iteration 28: many projects (2026-12-18, 04:29-04:39 Québec time)

1. **Inspected:** eleventh audit round by a Haiku auditor (Projects table, bulk actions, project page; persona with 25 repos), each finding checked in the code.
2. **Discovered:** missing or broken clones shown as clean; selections hidden by the filter counted and acted on; no single-row retry; filter keywords hover-only; a hidden column still sorting; an unexplained empty project page; New task offered for a project gone from disk.
3. **Changed:** see BACKLOG iteration 28.
4. **Why:** triage filters must not hide the broken projects, and a bulk action must never touch rows you cannot see.
5. **Files:** `src/projectstatus.ts`, `test/projectstatus.test.ts`, `ui/views/projects/table.js`, `ui/views/projects/bulk.js`, `ui/views/project.js`, i18n.
6. **Tests:** two new projectstatus tests (vanished folder, plain folder); lint, typecheck, full suite 914 (913 pass, 1 todo, 0 fail).
7. **Verified:** Playwright: 2 ticked, filter "demo" → "1 selected (1 more hidden by the filter)", Git > Fetch sent only `demo-web`; filter "notes" with both ticked hidden → Git disabled; project page with Ideas off and no tasks names "Ideas" and opens Automation (CI fixes, locked without GitHub, left out after a first try listed it); a removed project says so and shows no New task (screenshots reviewed).
8. **Against baseline:** 6 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** stale expanded detail, raw git output in notes, "Try again" not exercised live (needs a failing git job).
11. **Next:** refresh the overnight report; email if worthwhile.
