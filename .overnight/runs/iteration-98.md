# Iteration 98

1. Inspected: what a person sees while a write hangs (Pause, row Cancel), from the iter 94 QA backlog.
2. Found: `api.js` drives a "thin bar under the header", but the `#busy` element no longer exists in `ui/index.html`, so nothing ever showed. A 10 s hang looked like an ignored click.
3. Changed: restored `#busy` with an accent slide (still bar with reduced motion); `slowNotice()` shows one "Still waiting for Autobots to answer…" toast after 3 s for `act()` and `taskAction()`.
4. Why: feedback should be immediate and honest; a silent click invites a second click.
5. Files: `ui/index.html`, `ui/app.css`, `ui/lib/dialog.js`, `ui/components.js`, i18n fr/es.
6. Tests: typecheck, lint, full suite before PR.
7. Verification: Playwright faked 10 s hangs: notice at 4 s, error at 10 s; bar in a screenshot; no bar flicker during 20 s of idle polling on four views.
8. Versus baseline: hanging write feedback went from none to bar plus notice.
9. Regressions: none seen.
10. Remaining: 401 reason (low), Tasks search rebuild (low), Settings Providers dot (low).
11. Next: merge #161 and #163, then a fresh persona audit.
