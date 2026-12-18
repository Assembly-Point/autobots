# Iteration 29: when git says no (2026-12-18, 04:40-04:50 Québec time)

1. **Inspected:** the two open Projects items from iteration 28, then the failure notes on a phone and in French.
2. **Discovered:** an open "Changed files" detail kept showing files already committed; failure notes showed git's raw output; on a phone the note was cut off by the table's sideways scroll; the notes and the "checked"/"Read" lines were never translated.
3. **Changed:** `src/gitwhy.ts` turns common git refusals (offline, sign-in, repo not found, push rejected, diverged, local changes in the way, no identity, protected branch, lock file, conflicts, hooks) into a sentence with the next step; git's text stays under "What git said". Open details re-read when the row's branch, changes, ahead/behind, last commit or error move. Note lines stick to the left edge and wrap. Translated parts split into their own spans.
4. **Why:** "! [rejected] main -> main (fetch first)" does not tell most people to pull first.
5. **Files:** `src/gitwhy.ts`, `test/gitwhy.test.ts`, `src/projectstatus.ts`, `ui/views/projects/table.js`, `ui/views/projects/bulk.js`, `ui/views/projects/facts.js`, `ui/app.css`, i18n.
6. **Tests:** `test/gitwhy.test.ts` (9 real git messages, unknown text left alone); lint, typecheck, full suite 916 (915 pass, 1 todo, 0 fail).
7. **Verified:** Playwright: expanded demo-web, added a file, forced a status read: "Changed files ?? qa47-new.txt" appeared without reopening, and went away after removing it. Injected a rejected push note: desktop and 390 px French screenshots read "Pousser : Le dépôt distant a des commits que ce clone n’a pas…", "Le message de git" opens git's text, nothing cut off.
8. **Against baseline:** 4 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** a real failing push not run (no remote in the sandbox); sentences are matched on English git output (a git in another language falls back to the raw text).
11. **Next:** merge #117, then this; refresh the overnight report.
