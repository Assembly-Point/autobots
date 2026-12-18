# Overnight loop state

Authoritative state of the overnight product improvement loop (started 2026-12-18 01:32 Québec time, asked by Alex).

## Status
- Iteration: 123 (last; night window over, loop stopped after it). Merged: #87 (iter 1), #91 (iter 2), #98 (iter 3+4), #101 (iter 5), #102 (iter 6+7), #103 (iter 8), #105 (iter 9), #106 (iter 10), #107 (iter 11-14), #108 (iter 15), #109 (iter 16), #110 (iter 17), #111 (iter 18+19), #112 (iter 20+21), #113 (iter 22+23), #114 (iter 24), #115 (iter 25), #116 (iter 26), #117 (iter 27+28), #118 (iter 29-31), #119 (iter 32), #120 (iter 33+34), #121 (iter 35), #122 (iter 36), #123 (iter 37), #124 (iter 38), #125 (iter 39), #126 (iter 40), #127 (iter 41), #128 (iter 42), #129 (iter 43), #130 (iter 44), #131 (iter 45), #132 (iter 46), #133 (iter 47), #134 (iter 48-50), #135 (iter 51-52), #136 (iter 53-54), #137 (iter 55-56), #138 (iter 57-58), #139 (iter 59), #140 (iter 60-62), #141 (iter 63-64), #143 (iter 65-69), #144 (iter 70-72), #145 (iter 73-75), #146 (iter 76), #147 (iter 77-78), #148 (iter 79), #149 (iter 80), #150 (iter 81-82), #151 (iter 83), #154 (iter 84), #155 (iter 85-86), #156 (iter 87), #157 (iter 88-89), #158 (iter 90), #159 (iter 91-92), #160 (iter 93), #161 (iter 94), #162 (main fix), #163 (iter 95-98), #164 (iter 99), #165 (iter 100-102), #166 (iter 103-104), #167 (iter 105-106), #168 (iter 107-108), #169 (iter 109), #170 (iter 110-111), #171 (iter 112-113), #172 (iter 114-115), #173 (iter 116-117), #174 (iter 118), #175 (iter 119), #176 (iter 120-121), #177 (iter 122), #178 (iter 123). Progress emails sent to Alex after #98, #105, #112, #120, #124, #137, #141 (iter 69), #148 (iter 80), #155 (iter 86), #165 (iter 102) and #172 (iter 115). macOS CI runner was cancelled or still queued on #116, #117 and #120 (runner availability, not a test failure); ubuntu and windows passed.
- Branch per iteration: `claude/overnight-<n>`, one PR each, merged once CI passes.
- Sandbox: `AUTOBOTS_HOME=/home/user/sbx/home` (concurrency 0, autoqueue, CI, scouts and code index off), roots = two throwaway git repos, port 4791. Note: `concurrency: 0` does not stop the built-in `bionic` engine from picking a task; it fails at once (no local server), which gives blocked tasks to look at.
- Tools (cloud container, not in the repo): Playwright + `/usr/bin/google-chrome`; `shot.mjs` screenshots every page at 1400 and 390 px, `scan.mjs` flags stray `null`/`undefined`/`NaN` text, cropped text and horizontal scroll on every page.

## Rules kept
- Haiku for subagents; they are read-only auditors, never edit the repo or use the device tools.
- No renames or moves of existing files or folders, no deploys, no chores (gitignore, deps, lint).
- Every UI change is looked at on desktop and phone before it ships.

## How to resume
1. Read `BACKLOG.md` and the newest file in `runs/`.
2. Start the sandbox (see `runs/iteration-1.md`), take screenshots, pick the top unblocked backlog items.
3. Branch from `origin/main`, change, `npm run lint; npm run typecheck`, the tests for what changed, screenshots, PR, merge on green.

## Lessons
- Handoff file times drifted ahead of the real clock twice (iterations 54 to 58 and 59 to 67 are named up to two hours ahead). Read `TZ=America/Toronto date` before naming a handoff; never count forward from the last one.
- `concurrency: 0` in config.json is ignored (minimum 1), so the sandbox runner does try tasks: the built-in `bionic` and `api` engines fail at once with no keys. Harmless, and it gives blocked tasks to look at. Use the Pause button if a quiet runner is needed.
- Check agent findings on a screenshot before acting: the "Project page has no composer" finding was false.
- Main moves fast (other threads merge every few minutes) and GitHub cannot apply `merge=union` to CHANGELOG.md, so every PR conflicts there. Recipe: worktree on the PR branch, `git merge origin/main` (union merges locally), run lint + typecheck + full tests, push, merge right away.
- The sandbox `api` engine and Ask AI reach a keyless free provider (LLM7) over the internet with the demo prompts. Harmless (throwaway repos), but keep chat QA to a few calls.
- Stacking an iteration branch on the previous (unmerged) one, then merging main after that one is squash-merged, can duplicate whole blocks with no conflict (it happened to `approveAll` in `ui/views/tasks.js`). After such a merge, read `git diff origin/main` before pushing; lint catches duplicate functions, not duplicate keys.
- Busy state on a view that is rebuilt on every update must live outside the DOM (see `busyButton` in ui/lib/progress.js); test it for longer than one update.
