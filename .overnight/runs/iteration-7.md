# Iteration 7: onboarding and phone (2026-12-18, 02:00-02:35 Québec time)

1. **Inspected:** Setup page (basics, engines, first task) and touch use at 390 px, from the fourth Haiku audit round.
2. **Discovered:** Copy buttons on install hints copied whole sentences ("brew install gh, then gh auth login" pastes as one broken command; "(or run setup.bat...)" too). The first-task card pointed at "step 2" for folders, which are step 1. Small buttons and chips were 22-28 px tall on touch screens.
3. **Changed:** `splitHint` splits a hint into commands and notes; each command gets its own Copy. Step number fixed (fr/es too). Coarse-pointer CSS raises `.btn.sm`, `.chip` to 36 px and menu items and drawer actions to 44 px.
4. **Why:** a pasted install command that fails is the first thing a new user sees go wrong.
5. **Files:** `ui/lib/cmdhint.js` (new), `ui/views/setup.js`, `ui/app.css`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `test/cmdhint.test.ts` (new).
6. **Tests:** `test/cmdhint.test.ts` 4/4 (includes every real hint in `src/firstrun.ts`: no command starts with prose), lint 504 files 0 errors, typecheck clean, full suite before merge.
7. **Verified:** Playwright with touch emulation at 390 px: 0 visible small buttons or chips under 36 px on Setup, Home, Tasks, Ideas (desktop unchanged). Setup with a missing gh and an engine guide injected: codes are `brew install gh`, `gh auth login`, `npm install -g @anthropic-ai/claude-code`, the aside shows as text.
8. **Against baseline:** tests 855 -> more; 0 new console errors.
9. **Regressions:** none seen.
10. **Remaining:** hover-only info on touch, raw engine ids, server error classification.
11. **Next:** a fresh audit from a returning power user's view (keyboard, saved prompts, bulk actions).
