# Iteration 16: long actions, score rule, tags (2026-12-18, 03:20-03:50 Québec time)

1. **Inspected:** open backlog items (long-request feedback, server error classes, jargon tags, score on touch).
2. **Discovered:** the task panel is rebuilt on every live update, so the busy state added in iteration 14 could be lost mid-action (a second click possible after an update); the Ideas score tooltip said 0.7 × risk while the code uses 1.2.
3. **Changed:** `busyButton` in `ui/lib/progress.js` keeps busy state by key across rebuilds and shows "Still working…" after 15 s; used for Approve, Retry, Merge, Deploy, Open pull request. Score rule visible in the open idea card and corrected. Plainer project tags. Server error classification rejected (see BACKLOG).
4. **Why:** a busy state that disappears is no guard; a formula that lies about its weights misleads.
5. **Files:** `ui/lib/progress.js`, `ui/panels/drawer.js`, `ui/views/task-diff.js`, `ui/views/ideas.js`, `ui/views/project.js`, `src/brain.ts` (comment), i18n.
6. **Tests:** server 57/57 (new: unknown provider probe answers 404), lint, typecheck, i18n; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** 4 more issues closed, 1 rejected with reasons.
9. **Regressions:** none seen.
10. **Remaining:** phone Projects double heading, task-detail dialog URL, probe ids.
11. **Next:** probe ids 404, then a fresh audit round on Settings and Providers.
