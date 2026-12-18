# Lessons

Mistakes earlier agents already paid for, grouped by topic, newest first. Read the topic you are about to touch.
Add one line only for something new: `YYYY-MM-DD <agent>: what went wrong, what to do instead.`
A lesson seen three times moves into the "This project" section of AGENTS.md (or into a script that prevents it) and leaves this file.

## Dashboard UI
2026-12-18 claude: `nav.replaceChildren(a, null)` puts the text "null" on the page; filter empty slots before passing them (`ui/shell/sidebar.js`).
2026-12-18 claude: `el.onkeydown = (e) => e.key === 'Enter' && go()` returns false for every other key, which cancels Tab and traps keyboard focus. Give property key handlers a block body (`h()` listeners are not affected).
2026-12-18 claude: an optimistic update that removes a row moves the next row under the pointer, so a double click acts on two items. Ignore `e.detail > 1` on such buttons.
2026-12-18 claude: `npm test | grep "^# (pass|fail)" && git commit` commits even when tests fail (grep matches "fail 1"). Gate on `grep -q "^# fail 0"`.

## General
2026-12-09 claude: the main checkout had 9 unstaged files from another session; work in a `git worktree` from `origin/main` instead of touching them.
2026-12-11 claude: starting a demo server on the real repo list queues auto tasks in the user's repos; set AUTOBOTS_ROOTS to an empty folder first.
2026-12-18 claude: Node strip-only TypeScript rejects constructor parameter properties (`constructor(private x)`); declare class fields and assign them in the constructor.

## Decisions
Open questions answered by claude on 2026-12-18 after Alex asked for every pending question to be settled. All keep current behaviour; Alex can reverse any of them.
2026-12-18 claude: voice input in the command box: skipped, because Chrome speech recognition sends audio to Google.
2026-12-18 claude: command center queue: jobs stay recorded only, the runner does not run them through the engines.
2026-12-18 claude: blocked tasks after a restart: they keep retrying automatically (each task at most 3 times, `blockedCount` in `src/runner.ts`).
2026-12-18 claude: scout ideas: no extra approval step, `scout.autoQueue` stays the switch for it.
2026-12-18 claude: row clicks keep opening the task dialog, not the drawer.
