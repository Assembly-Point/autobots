# Iteration 45

1. Inspected: every view, by typing into each visible field and forcing a live redraw (Playwright, `typing.mjs`).
2. Found: the Projects filter and the Tasks filter lost keyboard focus on each live update (value kept, cursor gone). Measured: 2 of 16 views failed.
3. Changed: the view rebuild now gives focus and cursor back to search and filter boxes by name; the draft restore also matches inputs with no type attribute; the Tasks filter is a search box with no saved draft.
4. Why: with tasks running, live updates arrive every few seconds, so filtering meant clicking back into the box after each one.
5. Files: `ui/shell/render.js`, `ui/lib/drafts.js`, `ui/views/tasks.js`.
6. Tests: lint 591 files 0 errors, typecheck clean, `npm test` 929 (928 pass, 1 todo, 0 fail).
7. Verification: re-scan, 16 of 16 views ok (the goal box on a goal page is covered by the drawer in the scan).
8. Versus baseline: focus loss on live update is gone from every scanned view.
9. Regressions: none seen.
10. Remaining: Providers nested Test now button, Home caps, chart projection label, price list date, raw git errors on Branches.
11. Next: Providers row structure (nested-interactive).
