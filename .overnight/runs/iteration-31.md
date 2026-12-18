# Iteration 31: Carte by keyboard and by link (2026-12-18, 05:10-05:22 Québec time)

1. **Inspected:** the last two medium items (Carte nodes by keyboard, Carte selection in the address), then the Carte on desktop and phone.
2. **Discovered:** nodes could only be clicked; the selection was lost on reload; no mark showed which node was selected; "Gratuit" was hardcoded in French in the English UI.
3. **Changed:** nodes are buttons (tabindex, role, aria-pressed, Enter/Space); keyboard focus is given back after each poll and page update (cleared by a pointer click elsewhere); `#carte?sel=<node>`; a ring marks the selected node; "Free" with translations.
4. **Why:** keyboard and screen-reader users could not read any node; links should restore the view.
5. **Files:** `ui/views/carte.js`, `ui/lib/listurl.js`, `test/listurl.test.ts`, `ui/app.css`, i18n.
6. **Tests:** listurl 8/8 (one new); lint, typecheck, full suite.
7. **Verified:** Playwright with an injected graph (2 callers, 2 providers): Tab + Enter selects "ask", address `#carte?sel=app%3Aask`, panel shows it; after a 7 s poll focus is still on "ask" (a first try lost it when the page re-rendered: fixed); a link to `prov:openai` opens its panel; screenshots at 1400 and 390 px.
8. **Against baseline:** 4 more issues closed.
9. **Regressions:** none seen (drag still saves layout: code path unchanged).
10. **Remaining:** fresh audit round needed; backlog has only low items left.
11. **Next:** merge #117 and the PR for iterations 29 to 31; new Haiku story round.
