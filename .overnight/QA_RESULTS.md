# QA results

## Iteration 1
- DOM scan (`scan.mjs`, 16 pages x 2 widths): before, "null" text on 32 of 32 page views; after, 0. Cropped text: Settings tabs on phone fixed; "LM Studio (this computer)" ellipsis at 1400 px remains (intended ellipsis on a provider row).
- Screenshots looked at: header pill (dot visible on desktop, hidden on phone so Ask AI keeps one line), Settings on phone (tabs wrap on 3 lines, nothing cropped), Subscriptions on phone with no data ("–, needs a reading").
- `npm run lint` 0 errors; `npm run typecheck` 0 errors. No test covers these views; nothing to re-run.

## Iteration 2
- Playwright QA (`qa2.mjs`): empty Send shows "Describe the change first." and focuses the box; New task with spaces stays open with that validation message; a typed prompt survives Esc and a reload; queueing creates exactly 1 task and clears the kept text. All 5 checks pass.
- API: unknown engine → 400 `unknown_engine` (no task created), unknown repo → 400 `unknown_repo`, empty prompt → 400 `empty_prompt`. `test/server.test.ts` 55/55 (1 new test).
- Screenshots: Home (queued row now one short line), Agents card (new wording), empty project page.
- DOM scan: 0 stray text on 16 pages x 2 widths.

## Iteration 3
- `test/away.test.ts` 3/3 (new): counts only changes after the last visit, quiet when nothing changed or never visited, quiet after dismiss.
- Playwright `qa3.mjs`: card shows with a last visit 3 h ago (desktop, phone, French), disappears on reload (just seen) and on dismiss.
- Playwright `qa4.mjs`: Cancel in the task panel → task cancelled, notice has Undo → task queued again.
- DOM scan: no stray text; the only "cropped" hits are the new screen-reader-only text (expected; scanner now skips `.sr-only`).

## Iteration 4
- `test/taskdiff.test.ts` 9/9 (1 new: merged commit diff, and fallback when the commit is unknown). i18n catalog tests 9/9.
- Playwright `qa5.mjs`: 12 keyboard rows on Activity, Enter opens the task panel (URL `#activity/<id>`), 0 rows styled clickable without a handler; the Errors filter survives a reload; Settings lists Setup while steps remain, and the Providers tab reads "Providers, a provider is failing" to a screen reader.
- Screenshots: Ideas (agents read "Paused"), Branches phone ("1 newest commit").
- Before merging PR #91: merged main locally, full suite 888/888, lint 491 files 0 errors, typecheck 0.

## Iteration 5
- Playwright `qa6.mjs`: Enter on an Activity row opens the panel with focus inside it; Tab stays inside; Esc closes and focus returns to a task row.
- Playwright `qa7.mjs`: a blocked task's automatic explanation failed (no provider answered), and the panel then showed "What the runner recorded: Bionic could not answer: …".
- Not seen: Providers with a working provider (the sandbox has none); logic is one condition.
- Tests: attempt, needs, i18n 16/16; lint; typecheck.

## Iteration 6
- Playwright `qa8.mjs` with 116 tasks (runner paused, seeded, then cancelled): All shows 100 rows and "Show 16 more of 116"; one filter keystroke re-renders in 17 to 24 ms and shows 22 rows; Show more → 116; switching filter and back → 100 again.
- Not exercised in a browser: Git job loss and remote-computer failure paths (need a second computer or a runner restart mid-job); logic read and typechecked.
- `test/server.test.ts` 55/55, lint, typecheck.

## Iteration 7
- `test/cmdhint.test.ts` 4/4, run over every real install hint in `src/firstrun.ts`.
- Playwright `qa9.mjs` (touch emulation, 390 px): 0 visible `.btn.sm`/`.chip` under 36 px on Setup, Home, Tasks, Ideas; desktop sizes unchanged.
- Playwright `qa10.mjs` (state injected: gh missing, one engine guide): Setup shows `brew install gh` and `gh auth login` with a Copy each, the npm command alone, the aside as text.

## Iteration 8
- Playwright `qa12.mjs` (POST /api/tasks intercepted with a 600 ms delay and a fake answer, so no task was queued): drawer menu "Edit as a new task" fills the dialog with the task's request; pressing `c` with the dialog open leaves it alone; two Ctrl+Enter plus a click send 1 request and close the dialog; typing "x" after the first letter of "demo" in the Tasks filter gives "dxemo" with the caret at 2.
- Not exercised in a browser: Approve all scoped to a project (the sandbox has no inbox tasks); the server already filters by `repo`.
- lint, typecheck, i18n tests.

## Iteration 9
- `test/listurl.test.ts` 3/3, `test/ui-prefs.test.ts` 6/6.
- Playwright `qa13.mjs`/`qa14.mjs`: Blocked gives `#tasks?f=blocked`; typing "dark" gives `#tasks?f=blocked&q=dark` with no new history entries, and Back returns to `#home`; `#tasks/<id>?f=blocked&q=dark` opens the drawer and closing keeps the filters; a fresh browser on `#tasks?f=done&repo=notes-api` selects Done and notes-api; `#home`, `#project/demo-web`, `#projects`, `#settings`, `#nope` unchanged; 0 page errors.
- `qa15.mjs`: sidebar "Go to… Ctrl K" looked at in light and dark; a click opens the palette.
- `qa16.mjs` (1400 and 390 px): New task with typed text, pick a saved prompt: text replaced, "Replaced what you typed  Undo" in the dialog, Undo restores it. Same on the Home command box with the toast Undo. 0 page errors. Found on the way: a toast's button cannot be clicked under an open modal dialog (backlog).

## Iteration 10
- Playwright `qa18.mjs`: with New task open, a toast with Undo shows inside the dialog and its button works (before: "dialog intercepts pointer events"); closing the dialog moves remaining toasts back to the page; without a dialog toasts go to `#toasts` as before.
- Playwright `qa19.mjs` (sandbox, runner paused, 3 queued tasks): `#tasks?f=queued` shows 3 tick boxes; click + shift-click selects 3; Cancel 3 cancels all 3 (checked through `/api/state`); Undo puts 3 of 3 back in the queue. Looked at 390 px light (touch) and 1400 px dark. 0 page errors.
- lint 513 files 0 errors, typecheck, i18n tests.

## Iteration 11
- Playwright `qa20.mjs` (state injected through `page.route`): Home with only approval waits: "Nothing starts until you approve: 3 waiting for your approval", the link opens `#tasks?f=queued`; mixed: "Starting the queued task… 2 waiting for your approval"; `#project/demo-web` with run off: "Paused for this project. Resume this project" (looked at, 390 px); phone project list reads "2 need you"; Ideas with every project off shows the new notice with a link to Projects. 0 page errors.
- Projects toolbar cropped at 390 px, looked at before and after at 390 and 1400 px.
- lint, typecheck, i18n.

## Iteration 12
- `test/listurl.test.ts` 4/4 (per-page keys).
- Playwright `qa21.mjs` (ideas injected): tab click gives `#ideas?tab=picked`, project pick adds `&repo=demo-web`, a fresh browser on that link opens Picked for demo-web. 0 page errors.

## Iteration 13
- `test/cmdmode.test.ts` 3/3 (questions, polite change requests, plain instructions).
- Playwright `qa22.mjs`: "Can you add a dark mode?" -> Queue task; "How does the queue work?" -> Ask question; "Fix the flaky test" -> Queue task. 0 page errors.

## Iteration 14
- `test/server.test.ts` 56/56 (new: approve and cancel answer 409 on a task that moved on).
- Playwright `qa23.mjs` (requests intercepted, nothing queued): three Enters in the top box send 1 intake request; two clicks on the panel's Retry send 1 request; with the event stream and state answering 401, the lost-connection screen shows "Sign in again", which opens the token form. 0 page errors.

## Iteration 15
- `test/merge-fail.test.ts` 1/1 (a throwing merge writes "Merge failed: …", clears the phase, logs, frees the task); `test/listurl.test.ts` 4/4.
- Playwright `qa24.mjs`: Branches link on `#project/notes-api` opens `#branches?repo=notes-api` with notes-api picked (before: demo-web); picking demo-web rewrites the link; `#activity?level=warn` selects Warnings; Info rewrites to `?level=info`. 0 page errors.
- Header at 360 and 390 px (paused): "Tasks" and "Subscriptions" in full, Ask AI on one line, Resume visible; 1400 px unchanged. Providers chart key wraps "LM Studio (this computer)". `scan.mjs`: 0 stray texts, 0 cropped texts, 0 horizontal scroll on 16 pages at 1400 and 390 px.

## Iteration 16
- Playwright `qa27.mjs`: Retry in the task panel with the request held 17 s: disabled with a spinner, "Still working…" at 16 s (looked at), back to "Retry" when done; `qa23.mjs` again: 1 request for two Retry clicks, 1 intake for three Enters. Ideas card at 390 px shows the score rule (looked at). Project tags read "keeps a local branch (no remote)", "deploys after each merge". 0 page errors.
- lint, typecheck, i18n.

## Iteration 17
- Computers "blocked" link: URL `#tasks?f=blocked`, Blocked filter selected (Playwright, 1400 px).
- Request log KPIs: "est. cost today", "est. cost this month" (Playwright text).
- Selected filter count pill: white digits on green, light and dark screenshots.
- lint 0 errors, typecheck clean, 909 tests: 908 pass, 1 todo, 0 fail.

## Iteration 18
- Task-detail dialog: URL `#tasks/c6bd28b7?f=done` while open, `#tasks?f=done` after Escape; opened without a row, closes with no page error; the link reloads into the task panel.
- Request log (injected stream snapshot): Enter on a row expands it, focus stays on that row (`req-r2`), Space collapses it.
- Projects: phone shows "Git status and bulk actions", desktop "Projects".
- lint 0 errors, typecheck clean, 909 tests: 908 pass, 1 todo, 0 fail.

## Iteration 19
- Carte (graph answers intercepted): summary 3 → 6 requests across polls; on HTTP 500 it reads "Cannot reach autobots right now. Showing the last numbers."; no page error.
- Agents: report row has tabindex 0, Enter opens `#team/c6bd28b7`.
- Ask AI refresh after a turn and the backends notice: code review only (needs a live agent turn).

## Iteration 20
- Ask AI (intercepted busy chat, 40 messages): scrollTop 300 before, 300 after two background polls (max 5931); no page error.
- Agents: `#team` → `?by=computer`; clicking By project → `?by=project`; a fresh browser on `#team?by=project` shows By project.
- listurl tests 5/5; full suite 910: 909 pass, 1 todo, 0 fail.

## Iteration 21
- Home (injected: 3 blocked, 1 in a missing project, runner not paused): "Idle: 3 tasks need you below." desktop and phone; links show Branches.
- Retry all: dialog lists 2 tasks, 2 retry requests sent, notice "Skipped 1 task: old-gone-project is no longer on disk. Cancel it instead."

## Iteration 22
- Task details (log request held, then answered not retryable): Retry enabled before, disabled after with "Retry is off: this task's project is no longer on disk, or you vetoed the idea it came from."
- DOM scan (16 pages × 2 widths): 0 stray text, 0 crops, 0 horizontal scroll. `/api/state` 2.9 to 6.1 ms over 5 calls.

## Iteration 23
- Away card (last visit 3 h ago, 4 tasks delivered since): chip → `#tasks?f=done&since=…`, 4 rows, Done count 4, "Only what changed since you last looked (3h 0m ago)"; Show all → 100 rows, `#tasks?f=done`. Desktop and phone. No page error.

## Iteration 24
- Providers at 390 px: empty "Save and test" → "Paste the key first."; key typed, page left and reopened → new input holds the key; save request aborted → "Cannot reach autobots. Check that it is still running, then try again."
- Subscriptions Edit list (request held 1.2 s): button "Saving…" and disabled, second click and Enter send nothing (1 request), dialog closes after.
- Not exercised live: the chart tip on a real touch device (logic follows pointerType).

## Iteration 25
- Subscriptions: 4 tile labels are buttons; "Used" opens its definition under the tile grid and stays open across rebuilds (1400 and 390 px screenshots).
- Render cost per state frame measured (PERFORMANCE_AUDIT.md).

## Iteration 26
- Injected offline linked computer "laptop" (one running task, last seen 2 h ago): Tasks Open count 7 (6 local + 1); its row is dimmed, no spinner, badge "Last known: Running", header "offline, last known list · last seen 2h 0m ago".
- Agents: "Not reachable"; Computers: "Not reachable · last seen 2h 0m ago", title holds "connect ETIMEDOUT 192.168.1.20:4790".

## Iteration 27
- `test/peers-feed.test.ts`: feed 500 while summary answers → online, last list kept, `feedStale: true`; feed back → cleared.
- Injected online laptop with `feedStale`: header "could not refresh this list, showing the last one"; row link "open on laptop" → `http://192.168.1.20:4790/#tasks/p1abc`.

## Iteration 28
- Projects: tick 2, filter "demo" → "1 selected (1 more hidden by the filter)"; Git > Fetch POST `repos: ["demo-web"]`. Filter hiding both → Git button disabled.
- Project page (injected: Ideas off, CI locked, no tasks): "No tasks for this project yet. Off under Automation below: Ideas", Automation open. Removed project: notice shown, no New task button.
- projectstatus tests 15/15 (2 new).
- "Try again" on a failed row: code review only.

## Iteration 29
- Open detail refresh: add `qa47-new.txt` to demo-web, `loadStatus(true)` → detail lists it without reopening; removed → gone.
- Injected failed push note (1400 px en, 390 px fr): plain sentence, Try again, "What git said" shows the raw text; the phone note wraps inside the screen. No page errors.
- gitwhy tests 2/2.

## Iteration 30
- Ask AI links (qa49/qa50): 7 scenarios above, 0 page errors; the "link changed while on the page" case failed first and was fixed.

## Iteration 31
- Carte (qa51/qa52, injected graph): keyboard select, focus kept across poll, link restores selection, desktop and phone screenshots, 0 page errors.

## Iteration 32
- qa53 (injected): Home sections and row actions as expected at 390 and 1400 px; dialog reason line; 0 page errors. Dialog timeline showed "Cancelled" only because the injected task id does not exist on the server (it read another task's log): injection artefact, not a bug.

## Iteration 33
- Sandbox runner restart: activity 120 events at start. qa54 (390 px): Activity count line, Home 24 h link and since bar, 0 page errors.

## Iteration 34
- Branches (qa55, real git in the sandbox): states and chips correct, link keeps `show`, 0 page errors. Ideas changes: code review and lint only (the sandbox has no scout ideas).
