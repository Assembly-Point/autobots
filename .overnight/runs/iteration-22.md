# Iteration 22: task details Retry, report refresh (2026-12-18, 03:55-04:00 Québec time)

1. **Inspected:** task-detail dialog Retry; Home "All delivered" link; the whole app with the DOM scan for the report.
2. **Discovered:** Retry stayed disabled until the first log read and gave no reason when the server said no; "All delivered" opened a list that also holds cancelled tasks.
3. **Changed:** Retry is usable at once for blocked or cancelled tasks, and says why when the server marks it not retryable; the link says "All done" like the filter. OVERNIGHT_REPORT.md refreshed with a three-column comparison.
4. **Why:** a disabled button with no reason is a dead end.
5. **Files:** `ui/dialogs/task-detail.js`, `ui/views/home.js`, i18n, `.overnight/OVERNIGHT_REPORT.md`.
6. **Tests:** lint, typecheck, full suite.
7. **Verified:** Playwright with the log request held: Retry enabled before the log, disabled with the reason after a not-retryable answer; DOM scan 0 issues on 16 pages × 2 widths.
8. **Against baseline:** see OVERNIGHT_REPORT.md.
9. **Regressions:** none seen.
10. **Remaining:** away card scope, Carte keyboard, Ask AI state in the link.
11. **Next:** the away card "since you left" list.
