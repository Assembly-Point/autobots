# Iteration 55

1. Inspected: Projects table state (filter, sort) against the link.
2. Found: both lived in module memory only.
3. Changed: `projects` in the listurl keys; the table writes `q` and `sort` on repaint and reads them back when the link differs.
4. Why: a link restores the view (project rule); Tasks, Ideas, Branches already did.
5. Files: `ui/lib/listurl.js`, `ui/views/projects/table.js`, `test/listurl.test.ts`.
6. Tests: listurl 9 pass (1 new); lint, typecheck clean.
7. Verification: Playwright: `#projects?q=api&sort=-name` opens filtered and sorted; typing and sorting rewrite the link; the sidebar round trip keeps it.
8. Versus baseline: pages whose filters are in the link: Tasks, Ideas, Branches, Activity, Agents, Ask AI, Carte, Providers, Request log, Projects.
9. Regressions: none seen.
10. Remaining: goal per project and cancel (medium), renamed default branch (medium), Ideas score sort beyond 40 (low), offline peers (medium).
11. Next: a story round (new personas) to refill the backlog.
