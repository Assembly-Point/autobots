# Iteration 48

1. Inspected: Ideas page with more than 40 open ideas (injected state) and its link.
2. Found: the page silently showed the newest 40; the tab picked automatically was not in the link.
3. Changed: server sends `ideasOpen`; the page says "Showing the newest 40 of N open ideas."; the shown tab is always in the link.
4. Why: counts that look final but are not mislead; a link must restore the view (project rule).
5. Files: `src/server.ts`, `ui/views/ideas.js`, `ui/app.css`, catalogs.
6. Tests: lint 597 files 0 errors, typecheck clean, views and server tests 73 pass.
7. Verification: Playwright: hash `#ideas?tab=debating`, note text right; screenshot at 1400 px.
8. Versus baseline: n/a (new behaviour).
9. Regressions: none seen.
10. Remaining: Carte "Free" for unpriced, Ideas score sort beyond 40, Request log offline marker, offline peers' blocked work.
11. Next: Request log offline marker.
