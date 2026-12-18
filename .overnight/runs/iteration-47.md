# Iteration 47

1. Inspected: Ideas, Team, Computers, Request log, Ask AI and Carte, by two Haiku auditors (read-only, persona-driven, code quotes required), then each finding checked by hand.
2. Found: 15 findings, 10 confirmed. Worst: Ask AI lost a refused message; Carte totals froze after 300 requests a day.
3. Changed: see handoff `2026-12-18-1215-claude-overnight-47-audit-fixes.md` (7 fixes).
4. Why: wrong numbers and lost text are the two things users trust least.
5. Files: `ui/views/{ide,carte,team,computers,ideas,requests}.js`, `ui/lib/listurl.js`, `ui/app.css`, `src/graph.ts`, `src/routes/gateway.ts`, `test/graph.test.ts`, catalogs.
6. Tests: new graph test; lint 595 files 0 errors; typecheck clean; `npm test` 930 (929 pass, 1 todo, 0 fail).
7. Verification: screenshots of Carte (empty, phone), Team, Computers at 1400 and 390 px.
8. Versus baseline: tests 855 -> 930.
9. Regressions: none seen.
10. Remaining: 5 new open items in BACKLOG (Carte "Free", Ideas cap, Request log offline, Ideas tab URL, offline peers).
11. Next: Ideas tab in the URL and the Ideas cap note.
