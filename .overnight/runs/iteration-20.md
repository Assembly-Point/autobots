# Iteration 20: Ask AI keeps your place, Agents grouping in the link (2026-12-18, 03:45-03:50 Québec time)

1. **Inspected:** Ask AI while an answer runs in the background; the Agents grouping switch.
2. **Discovered:** the background wait repainted the chat every 2.5 s and jumped to the bottom, so older messages could not be read; "By project" was kept only in localStorage.
3. **Changed:** `paintChat` keeps the scroll position when the same chat repaints with the same messages; `team: [['by', 'teamBy']]` in `ui/lib/listurl.js`, the link wins over the remembered choice.
4. **Why:** a reader scrolled up must not be yanked down by a refresh; every view state belongs in the URL.
5. **Files:** `ui/views/ide.js`, `ui/views/team.js`, `ui/lib/listurl.js`, `test/listurl.test.ts`.
6. **Tests:** listurl 5/5 (new: Agents grouping), lint, typecheck, full suite 910 (909 pass, 1 todo, 0 fail).
7. **Verified:** Playwright with an intercepted busy 40-message chat: scrolled to 300 px, two background polls later still at 300 px, no page error; `#team?by=project` in a fresh browser opens By project.
8. **Against baseline:** 2 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** Ask AI project and chat in the address, Carte nodes by keyboard and selection in the address.
11. **Next:** refresh the overnight report, then a tenth audit round (first-run and Setup on a phone).
