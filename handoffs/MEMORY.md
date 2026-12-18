# Lessons

Mistakes earlier agents already paid for, grouped by topic, newest first. Read the topic you are about to touch.
Add one line only for something new: `YYYY-MM-DD <agent>: what went wrong, what to do instead.`
A lesson seen three times moves into the "This project" section of AGENTS.md (or into a script that prevents it) and leaves this file.

## Dashboard UI
2026-12-18 claude: `nav.replaceChildren(a, null)` puts the text "null" on the page; filter empty slots before passing them (`ui/shell/sidebar.js`).
2026-12-18 claude: `el.onkeydown = (e) => e.key === 'Enter' && go()` returns false for every other key, which cancels Tab and traps keyboard focus. Give property key handlers a block body (`h()` listeners are not affected).

## General
2026-12-09 claude: the main checkout had 9 unstaged files from another session; work in a `git worktree` from `origin/main` instead of touching them.
2026-12-11 claude: starting a demo server on the real repo list queues auto tasks in the user's repos; set AUTOBOTS_ROOTS to an empty folder first.
2026-12-18 claude: Node strip-only TypeScript rejects constructor parameter properties (`constructor(private x)`); declare class fields and assign them in the constructor.
