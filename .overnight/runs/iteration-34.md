# Iteration 34: ideas and branches (2026-12-18, 05:58-06:15 Québec time)

1. **Inspected:** twelfth audit round by a Haiku auditor on Ideas and Branches (Inès reviewing scout ideas, Tom cleaning 30 branches); each finding checked in the code.
2. **Discovered:** a branch git could not compare was reported "Merged" (and cached); Dropped ideas could not be vetoed and could come back; heading count vs tabs; bare score numbers and a literal "proposed"; no way to filter branches by state.
3. **Changed:** see BACKLOG iteration 34. `src/branches.ts`: `ahead` is `number | null`, state `unknown`, failures not cached.
4. **Why:** "Merged" is read as "safe to delete": it must never be a guess.
5. **Files:** `src/branches.ts`, `test/branches.test.ts`, `ui/views/branches.js`, `ui/views/ideas.js`, `ui/lib/listurl.js`, i18n.
6. **Tests:** branches 5/5 (unknown case new: it failed with "merged" before); lint, typecheck, full suite 922 (921 pass, 1 todo, 0 fail).
7. **Verified:** restarted the sandbox runner on the new code, made two branches in the throwaway demo-web repo: "autobots/qa-open · Waiting to merge · 1 commit ahead" and "autobots/qa-merged · Merged"; chips filter to each, `?show=merged` in the address, at 1400 and 390 px, no page errors.
8. **Against baseline:** 5 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** an approve step for ideas is a product decision (left for Alex); raw git errors on Branches.
11. **Next:** PR; email Alex a summary of the night with screenshots.
