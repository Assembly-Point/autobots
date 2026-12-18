# Iteration 19: Agents, Carte, Ask AI (2026-12-18, 03:40-03:50 Québec time)

1. **Inspected:** ninth audit round by a Haiku auditor (Agents, Carte, Ask AI); each finding checked in the code before acting.
2. **Discovered:** mouse-only report rows; Ask AI's Changes and file tree stale after an answer; a silent backends failure that made the menu say nothing was ready; "1 messages"; Carte totals frozen after the first paint and error answers parsed as data.
3. **Changed:** `pressable` report rows; refresh Changes and tree after each turn; error notice on backends; `plural`; Carte `getGraph` checks `r.ok`, `setSummary` keeps the line current and says when autobots cannot be reached.
4. **Why:** a number on screen must be current or say it is not; keyboard users could not open a report.
5. **Files:** `ui/views/team.js`, `ui/views/ide.js`, `ui/views/carte.js`, i18n.
6. **Tests:** lint, typecheck, full suite.
7. **Verified:** Playwright: Carte line 3 → 6 requests across polls, then "Cannot reach autobots right now. Showing the last numbers." on a 500, no page error; Agents report row focused, Enter opens `#team/<id>`.
8. **Against baseline:** 5 more issues closed, 1 rejected.
9. **Regressions:** none seen.
10. **Remaining:** Carte node keyboard access, Ask AI scroll jump while waiting, view state in the address for Agents/Ask AI/Carte.
11. **Next:** the Ask AI scroll jump (medium, high annoyance).
