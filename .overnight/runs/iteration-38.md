# Iteration 38

1. **Inspected:** Providers, Subscriptions, Usage and Statistics views and the server code behind them, by a Haiku auditor against the "never show an estimate as confirmed" rule; findings checked by hand.
2. **Discovered:** a $0 spend cap paused an engine for the month; the token total hid that it was partly estimated; the Providers share toggle was not in the link; several usage sentences are built in English on the server.
3. **Changed:** the first three.
4. **Why:** an engine silently out for a month is the costliest surprise here; the other two are honesty and link-restores-the-view rules.
5. **Files:** `src/spend.ts`, `src/stats.ts`, `ui/views/accounts.js`, `ui/views/stats.js`, `ui/views/providers.js`, `ui/views/providers-overview.js`, `ui/lib/listurl.js`, three tests, catalogs.
6. **Tests:** full suite 927 (926 pass, 1 todo, 0 fail), lint 577 files 0 errors, typecheck clean.
7. **Verification:** Playwright on the sandbox: Tokens chip sets `#providers?share=tokens`, a reload opens the charts with Tokens selected; Statistics shows the plain total when nothing was estimated (`tokensEst: false` in the real state).
8. **Compared to baseline:** 855 tests at the start, 927 now.
9. **Regressions:** none seen.
10. **Remaining:** structured usage text for translation; price list date; projection label; Home attention caps; approve step for ideas (Alex's call).
11. **Next:** structured usage text, or a fresh story round.
