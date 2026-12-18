# Iteration 49

1. Inspected: Carte and Request log cost labels for models missing from the price table.
2. Found: unknown prices counted as $0 and showed as "Free" (green).
3. Changed: requests carry `unpriced`; the graph counts them per provider; Carte says "No price" (or "$x+"), the Request log row says "no price".
4. Why: "Free" on a paid provider misleads about spend; project rule: never show an estimate as confirmed.
5. Files: `src/requests.ts`, `src/routes/gateway.ts`, `src/graph.ts`, `ui/views/carte.js`, `ui/views/requests.js`, `test/graph.test.ts`.
6. Tests: graph, requests and gateway tests 21 pass; lint 599 files 0 errors; typecheck clean.
7. Verification: screenshots 1400 and 390 px with an injected graph (priced, unpriced, free providers).
8. Versus baseline: n/a.
9. Regressions: none seen.
10. Remaining: Ideas score sort beyond 40 (low), offline peers' blocked work (medium).
11. Next: fresh audit of Home, Tasks and the task panel from a returning user's view.
