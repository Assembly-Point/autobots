# Iteration 54

1. Inspected: Projects table, project page, goal cards and goal planning (Haiku audit, 7 findings, all real).
2. Found: goals marked Done with cancelled or unmerged work; failed goals spinning forever; Automation count including locked switches; no way to see blocked tasks per project on the desktop table.
3. Changed: 4 fixes, see handoff `2026-12-18-0715-claude-overnight-54-goals-projects.md`.
4. Why: a green Done that is not done is the worst kind of status.
5. Files: `src/views.ts`, `src/brain.ts`, `ui/components.js`, `ui/views/project.js`, `ui/views/projects/table.js`, `test/views.test.ts`.
6. Tests: views 17 pass (1 new); lint, typecheck, full suite below.
7. Verification: Playwright with injected blocked tasks: "3 need you", filter "blocked" leaves 1 of 3; screenshot at 1400 px.
8. Versus baseline: n/a.
9. Regressions: none seen.
10. Remaining: goal per project and cancel (medium), renamed default branch (medium), Projects sort and filter in the link (low).
11. Next: Projects sort and filter in the link.
