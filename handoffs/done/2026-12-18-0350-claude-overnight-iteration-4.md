---
status: done
---
# Overnight loop, iteration 4: setup skip, merged diffs, keyboard rows

- **Agent:** claude (Opus 5.5), Haiku auditors
- **Asked at:** 2026-12-18 03:10
- **Finished at:** 2026-12-18 03:50

## Asked
Second audit round of the overnight loop, then the top fixes.

## Plan
- [x] Setup skip wording and visibility
- [x] merged task diff from the merged commit, with a test
- [x] paused scouts, Ask chat undo, Branches stale error
- [x] keyboard rows (`pressable`), Activity filter remembered
- [x] fr/es gaps; changelog line; checks; screenshots

## Decisions
- Skipping setup still marks it done (the server's intent: stop steering the user), but Setup stays in Settings while a step is todo.
- Merged diff is `<commit>^1..<commit>`: the whole change for a squash or a merge commit, the last commit for a multi-commit rebase.

## Files touched
- `src/taskdiff.ts`, `test/taskdiff.test.ts`, `ui/shell/nav.js`, `ui/views/setup.js`, `ui/views/ideas.js`, `ui/views/branches.js`, `ui/views/activity.js`, `ui/views/computers.js`, `ui/views/home.js`, `ui/panels/ask.js`, `ui/lib/dom.js`, `ui/lib/prefs.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`

## Changelog line
Merged tasks still show their changes, skipping setup keeps it in Settings, and more lists open with the keyboard.

## Retro
- **Duration:** ~40 min.
- **Verified how:** unit tests, Playwright script, screenshots.
- **Wasted time on:** other: CHANGELOG conflicts on every PR as main moves.
- **Faster next time:** merge main locally right before merging the PR.
- **Perfect?** yes; fr/es strings written by me.
- **Follow-up:** none.
