# Iteration 46

1. Inspected: Providers page structure, axe-core (wcag2a/aa) on every page in light and dark.
2. Found: `nested-interactive` on 5 nodes: Test now (provider rows) and Install now (engine rows) were inside `<summary>`.
3. Changed: the buttons render beside the `<details>` and sit over the header's right edge; the header keeps room for them.
4. Why: a button inside a summary is announced as part of the toggle, and Space or Enter on it is ambiguous.
5. Files: `ui/views/providers.js`, `ui/app.css`.
6. Tests: lint 593 files 0 errors, typecheck clean.
7. Verification: axe 0 violations on all pages, both themes (baseline at iteration 42: 38 light / 25 dark contrast nodes plus 5 nested). Screenshots 1400 and 390 px look as before.
8. Versus baseline: first fully clean automated accessibility run.
9. Regressions: none seen.
10. Remaining: Home caps, chart projection label, price list date, raw git errors on Branches.
11. Next: Branches raw git error text.
