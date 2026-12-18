# Iteration 17: Settings and Providers say what is estimated (2026-12-18, 03:20-03:45 Québec time)

1. **Inspected:** eighth audit (Settings, Providers, Request log, Computers), checked each finding in the code.
2. **Discovered:** costs shown as facts are list-price estimates; the quota bar was called "Spending"; settings import hid the keys it skipped; Computers count links did not carry their filter; selected filter buttons had unreadable counts.
3. **Changed:** "est." labels with the pricing source on hover, neutral "est. money saved", "Quota left", import notice names skipped keys, `#tasks?f=` links, white count pill on filled buttons.
4. **Why:** a number must say where it comes from and never show an estimate as confirmed (AGENTS.md section 11); a silent skip looks like success.
5. **Files:** `ui/views/requests.js`, `ui/views/providers-overview.js`, `ui/views/providers.js`, `ui/views/settings.js`, `ui/views/computers.js`, `ui/app.css`, i18n.
6. **Tests:** lint (529 files), typecheck, full suite 909 (908 pass, 1 todo, 0 fail).
7. **Verified:** Playwright: Computers "blocked" link opens `#tasks?f=blocked` with Blocked selected; Request log KPIs read "est. cost today"; count pill screenshot light and dark.
8. **Against baseline:** 5 more issues closed, 1 rejected with reason.
9. **Regressions:** none seen.
10. **Remaining:** phone Projects double heading, task-detail dialog URL, keyboard access for request rows and usage chart.
11. **Next:** those three.
