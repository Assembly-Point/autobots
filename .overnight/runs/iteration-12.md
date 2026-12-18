# Iteration 12: Ideas in the link (2026-12-18, 05:00-05:15 Québec time)

1. **Inspected:** Ideas page URL state (AGENTS.md rule), from the sixth audit.
2. **Discovered:** the Ideas tab lived in a module variable, so a link or a reload always opened the first tab.
3. **Changed:** `ui/lib/listurl.js` now has per-page keys (`pageQuery`, `applyPageQuery`); Ideas keeps `tab` and `repo`.
4. **Why:** every tab and filter in the URL.
5. **Files:** `ui/lib/listurl.js`, `ui/views/ideas.js`, `ui/panels/drawer.js`, `ui/shell/render.js`, `test/listurl.test.ts`.
6. **Tests:** listurl 4/4, lint, typecheck; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** one more AGENTS.md rule violation closed.
9. **Regressions:** none seen.
10. **Remaining:** command box routing, jargon tags, score formula on touch, double heading on phone Projects.
11. **Next:** command box routing with sentence tests.
