# Iteration 25: performance check, definitions on tap (2026-12-18, 04:10-04:17 Québec time)

1. **Inspected:** render cost per live update on four pages (Chrome metrics); Subscriptions tiles on a phone; the Claude sign-in dialog text.
2. **Discovered:** render cost is small (under 10 ms of script per frame), so the old "repaint before change check" item is not worth changing; Subscriptions tile definitions existed only as hover titles; the sign-in text said "this computer", wrong when reading on a phone, and its French had a space before ";" and straight apostrophes.
3. **Changed:** `explainable()` moved to `ui/lib/explain.js` and used for the Subscriptions tiles, with the opened definition placed under the whole grid; sign-in text names "the computer that runs autobots" (French typography fixed).
4. **Why:** definitions must be reachable on touch; measured before deciding on performance work.
5. **Files:** `ui/lib/explain.js` (new), `ui/views/providers.js`, `ui/views/usage.js`, `ui/views/accounts.js`, i18n, `.overnight/PERFORMANCE_AUDIT.md`.
6. **Tests:** lint, typecheck, full suite 911 (910 pass, 1 todo, 0 fail).
7. **Verified:** Playwright: 4 tile labels open their definition, it stays open across live rebuilds, placed under the grid at 1400 and 390 px (screenshots looked at; the first try inside the tile stretched the row and was redone).
8. **Against baseline:** 2 more issues closed, 1 closed as not worth it with a measurement.
9. **Regressions:** none seen.
10. **Remaining:** Carte keyboard, Ask AI state in the link.
11. **Next:** a new story round (team lead with several computers).
