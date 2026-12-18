# Iteration 24: connecting a provider on a phone (2026-12-18, 04:02-04:10 Québec time)

1. **Inspected:** tenth audit round by a Haiku auditor (Subscriptions, adding a provider key, persona on a 390 px phone); each finding checked in the code.
2. **Discovered:** raw browser network errors; typed keys lost on a page rebuild; silent empty Save; double-submittable Subscriptions dialogs; a chart tip unusable on touch; hover-only reasons; variable names and file paths shown to newcomers; a mouse-only row.
3. **Changed:** see BACKLOG iteration 24.
4. **Why:** a newcomer on a phone hits each of these in the first five minutes.
5. **Files:** `ui/lib/api.js`, `ui/panels/ask.js`, `ui/views/providers.js`, `ui/views/usage.js`, i18n.
6. **Tests:** lint, typecheck, full suite 911 (910 pass, 1 todo, 0 fail).
7. **Verified:** Playwright at 390 px: empty Save shows "Paste the key first."; a typed key survives leaving and coming back to Providers (new input node, same value); an aborted save shows the new network message; Edit list Save turns "Saving…", disabled, and a second press sends nothing (1 request).
8. **Against baseline:** 8 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** Claude sign-in copy for phones, Subscriptions tile definitions.
11. **Next:** those two, then a performance pass (render cost per live update).
