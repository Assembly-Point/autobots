# Backlog

Ranked by user impact, confidence and low risk. `[x]` done (with PR), `[ ]` open, `[-]` rejected (with why).
Evidence: file:line at commit f38cec0, verified by the orchestrator unless marked (agent).

## Iteration 1 (PR #87, merged)
- [x] Sidebar shows a stray "null" on every page (`ui/shell/sidebar.js:39-51`, replaceChildren stringifies null).
- [x] Status pill dot invisible in the header: a later `.pill { display: inline-block }` (`ui/app.css:685`) cancels the flex layout.
- [x] Settings section tabs cropped on phone (`ui/app.css:1632-1634`): wrap instead of hidden horizontal scroll.
- [x] Subscriptions says "not soon" in green with no data (`ui/views/usage.js:95-96`): show "–, needs a reading".

## Open, high
- [x] (iter 2) Agents card: "Starting the next task…" and "All quiet in 0 projects" while tasks are blocked and nothing can start (`ui/views/team.js:76,97`).
- [-] (iter 2, false finding: the project page does have the composer above, on desktop and phone) Project page empty state says "Describe a change above" but there is no composer (`ui/views/project.js:57`): use `emptyState` with a New task button.
- [x] (iter 2) Blank submit in the command box does nothing (`ui/shell/command.js:180`); New task accepts whitespace-only text (`ui/dialogs/new-task.js:17-22`).
- [x] (iter 2) Queued rows repeat the whole engine-wait sentence (`ui/components.js:62`): short line, full text in the title, detail once in the Home banner.
- [x] (iter 2) `POST /api/tasks` returns code `error` for an unknown repo or empty prompt, and accepts any engine (`src/routes/tasks.ts:83-91`).
- [-] (iter 3, deferred: machine CPU/memory numbers change every beat, so a no-change check saves nothing without splitting them out; localhost only) SSE heartbeat re-sends the full ~96 KB state every 5 s with no change (`src/server.ts:154-157`); keep the stall check (`ui/shell/render.js:90`) working.

## Open, medium
- [x] (iter 2) Waiting banner showed on a project page with nothing queued there: now only when something is queued.
- [x] (iter 3) Cancel from the drawer has no Undo, unlike rows (`ui/panels/drawer.js:159`, `ui/components.js:99-113`).
- [-] (iter 3, by design: "a blocked task has one main action" in components.js) Blocked task in the drawer: Cancel hidden in the menu (`ui/panels/drawer.js:161,169`).
- [x] (iter 2) New task dialog loses the typed prompt on Esc or Cancel (`ui/lib/drafts.js:18`).
- [x] (already done: the dialog lists saved prompts) Saved prompts not offered in the New task dialog (`ui/dialogs/new-task.js`, `ui/lib/templates.js`).
- [x] (iter 3) Projects filter placeholder cropped (`ui/views/projects/table.js:383`).
- [ ] Ideas can only be vetoed, never started (`ui/views/ideas.js:107`, `src/routes/tasks.ts:171`).
- [x] (iter 3) Home: "since you last looked" summary for returning users (`ui/views/home.js`).
- [-] (by design: the tab bar mirrors the Claude app; Tasks is one tap away from Home) Phone tab bar has no Tasks entry (`ui/shell/tabbar.js:6`).
- [x] (already done: "Point a tool here" link) Carte empty state has no next step (`ui/views/carte.js:266`).
- [x] (iter 3) Settings attention dot is colour only, no accessible name (`ui/views/settings-frame.js:13`).
- [x] (iter 5) Engine error summary cut at 160 chars loses the task title (`src/attempt.ts:158`).
- [-] (iter 25) Header and sidebar repaint on every SSE frame before the change check (`ui/shell/render.js:72-113`): measured under 10 ms of script per frame; not worth the risk (PERFORMANCE_AUDIT.md).
- [x] (iter 69: history is read once now; summary() once per frame) Server: history.json read twice and `summary()` computed twice per state frame (`src/server.ts:64,90-100`).
- [x] (iter 69: frames skipped past 4 MB unsent) SSE clients have no backpressure (`src/server.ts:123,167`).

## Iteration 4 (second audit round: secondary pages, 6 new personas)
- [x] Setup "Skip for now" said "Setup finished" and then hid Setup from Settings (`ui/views/setup.js:219`, `ui/shell/nav.js:15`).
- [x] Merged tasks showed "the branch is gone, no change to show" (`src/taskdiff.ts:100`): diff the merged commit instead.
- [x] Ideas: paused scouts each said "waiting for the next pass" (`ui/views/ideas.js:27`).
- [x] Ask AI: deleting a chat had no Undo (`ui/panels/ask.js:182`).
- [x] Branches: refresh errors hidden once data is shown; "1 newest commits" (`ui/views/branches.js:82`).
- [x] Activity/Branches/Computers/Home cards: clickable rows not reachable by keyboard; Activity filter not kept on reload; filter buttons without aria-pressed.
- [x] French: 10 missing keys (models list, PR text drafting, diff states, project tag label).
- [x] (iter 5) Task panel does not move focus on open or restore it on close (`ui/panels/drawer.js`).
- [-] (iter 5: the Run tasks switch already pauses a project, and tasks made by the other switches just wait) One-click "Pause project" for the night (switches exist one by one, `ui/views/project.js:14`).
- [x] (iter 5) Ask AI fallback: when the automatic "why is this blocked" answer fails, show the attempt's own reason (`ui/panels/task-chat.js`).
- [x] (iter 5) Peer task actions: button stays disabled after an error (`ui/views/peer-tasks.js`, `actOn`).
- [x] (iter 5, only once a provider works; built-in local servers always count as connected) Providers on phone: 17 "add a provider" chips before any connected provider (`ui/views/providers.js:512`).
- [x] (iter 5, cap raised to 400) Engine error summary cut at 160 chars (`src/attempt.ts:158`).
- [x] (iter 5) Ask AI: Enter during a running answer does nothing silently (`ui/panels/ask.js:170`).
- [ ] Global delivery mode (merge / PR / branch) has no UI; config.json only.

## Iteration 6 (third audit round: scale and error recovery)
- [x] Tasks list drew every match (up to 300 kept tasks) on every update and keystroke (`ui/views/tasks.js:44`): pages of 100 with "Show N more".
- [x] Git job poll retried forever on errors and left "Working…" when the runner forgot the job (`ui/views/projects/bulk.js:249-253`).
- [x] Another computer's Projects: a failed read left a skeleton forever with no retry (`ui/views/projects/table.js:50,252`).
- [x] `reportDone` rejection went unlogged (`src/routes/tasks.ts:170`).
- [-] Per-row `S.repos.some` and per-project filters (O(rows x repos)): tens of repos, ≤100 rows per page now; not worth the churn.
- [-] Merge result "discarded": false finding, `mergeTask` already writes "Merge failed: …" on the task.
- [ ] Server error classification by message text (`src/server.ts:266`): throw HttpError at the source for "no provider" and intake provider failures (medium risk: check `bad_request` consumers).

## Iteration 7 (fourth audit round: onboarding and phone)
- [x] Setup copy buttons copied prose ("brew install gh, then gh auth login", "...   (or run setup.bat)") (`ui/views/setup.js:118`): each command gets its own Copy, advice stays text (`ui/lib/cmdhint.js`).
- [x] "Pick a project folder in step 2" when folders are step 1 (`ui/views/setup.js:163`).
- [x] Touch targets: small buttons, chips, menu items and drawer actions grow to 36-44 px on touch screens only.
- [-] Dialog max height: Chrome's modal dialog already caps height and scrolls.
- [x] (iter 69) Hover-only info on touch: the last folder gets no disabled Remove (its reason was hover-only); status dots already have a text pill beside them.
- [x] (iter 64) Raw engine ids in onboarding text ("Ready: api"): readable names.

## Iteration 8 (fifth audit round: returning power user)
- [x] New task could be queued twice by a double click or two Ctrl+Enter (`ui/dialogs/new-task.js:27`): busy flag, button disabled while sending.
- [x] "Approve all" on Tasks approved every project even with the list narrowed to one, and gave no count (`ui/views/tasks.js:53`).
- [x] No way to ask again with a tweak: drawer menu "Edit as a new task" opens New task with the request filled in.
- [x] Tasks filter jumped the caret to the end on every key (`ui/views/tasks.js:53`).
- [x] Single-key shortcuts (c, a, g) fired behind an open dialog (`ui/shell/boot.js:104`).
- [x] (iter 10) Bulk select on the Tasks tab for Queued and Blocked (`ui/views/tasks-pick.js`): Cancel N with Undo, Retry N for blocked. Home's selection left as it is.
- [x] (iter 9) Saved prompts: choosing one overwrote typed text with no undo (`ui/shell/command.js:51`); now Undo, and offered in New task too (Undo inside the dialog: a toast under a modal cannot be clicked).
- [x] (iter 10) Toasts with an action were unclickable while any modal dialog was open: toasts now go inside the open modal and move back when it closes (`ui/lib/dialog.js`).
- [x] (iter 9) Tasks filter, project and search not in the URL (AGENTS.md rule): `#tasks?f=&repo=&q=`, rewritten in place (`ui/lib/listurl.js`).
- [x] (iter 9) Ctrl+K not shown anywhere in the UI: sidebar "Go to… Ctrl K" opens the palette.
- [x] (iter 18) Task-detail dialog (row click) is not in the URL; the drawer is.

## Iteration 11 (sixth audit round: Ideas, a new user's first hour on a phone)
- [x] Home said "Starting the next of N queued tasks" for tasks waiting for approval, which never start (`ui/views/home.js:22`): approval waits counted apart with a link; "1 queued tasks" fixed.
- [x] A paused project's page said work was starting (`ui/views/project.js:52`): "Paused for this project" with Resume.
- [x] Phone project list counts explained only by hover (`ui/views/project.js:71-72`): "2 need you", "1 working".
- [x] Ideas said "Waiting for the first pass" forever when every project has ideas off (`ui/views/ideas.js:120`).
- [x] Projects toolbar: "3 of 3 projects" crushed under Update all at 390 px (`ui/app.css:1585`, nowrap text allowed to shrink). The DOM scan missed it (overlap, not overflow).
- [x] (iter 13) Command box sent polite change requests ("Can you add a dark mode?") to Ask AI: they are work now (`ui/lib/cmdmode.js`, sentence tests). "List…"/"Describe…" stay questions: both readings exist and the button label says which.
- [x] (iter 12) Ideas tab and project in the URL (`#ideas?tab=picked&repo=web`); sort stays a remembered choice.
- [x] (iter 16) Project tags: "keeps a local branch (no remote)", "deploys after each merge".
- [x] (iter 16) Ideas score rule shown in the open card; the hover text said 0.7 × risk while `judge()` uses 1.2: corrected.
- [x] (iter 18) Phone Projects page shows two "Projects" headings (cards, then the table).

## Iteration 14 (seventh audit round: error recovery)
- [x] Top box: a second Enter while the first was out could queue the task twice (`ui/shell/command.js:201`); the questions form too.
- [x] Approve and Cancel on a task that already moved on answered 200 and a green toast (`src/routes/tasks.ts:128`): 409 with the reason now.
- [x] Approve, Retry, Merge, Deploy and Open pull request in the task panel had no busy state; Open pull request is also refused (409) while one is being opened.
- [x] Lost connection with an expired sign-in only said "Retrying…": "Sign in again" button.
- [x] (iter 15) Merge that throws was silent (`src/merge.ts:110`): "Merge failed: <reason>" on the task and in the log, with a test.
- [x] (iter 16) "Still working…" after 15 s on long actions. Found on the way: task panel buttons lost their busy state on every live update (the panel is rebuilt); `busyButton` keeps it by key.
- [x] (iter 16) Unknown provider ids answered 200 on probe (`src/routes/accounts.ts:244`, apply `probe_provider`): 404 now, with a test.
- [-] (iter 16) Server error classification by message text (`src/server.ts:266`): rejected for now. Several domain throws (runner.add, tools, brain) rely on it for 400s; changing them is medium risk for little user gain on a local, single-user tool where the raw message helps "Copy for AI".

## Iteration 15 (own look: Activity, Branches)
- [x] A project page's Branches link opened another project's branches (`ui/views/branches.js:74` ignored the project you came from).
- [x] Branches project and Activity level not in the URL: `#branches?repo=`, `#activity?level=`.
- [x] Log line "retrying a blocked task automatically" did not say which task (`src/runner.ts:722`).
- [x] Phone header: "Ask AI" wrapped onto two lines and the page name was cut to "Ta…" at 360 px when paused; Ask AI stays on one line and the Paused pill hides on phones (Resume already says it).
- [x] Providers chart key cut "LM Studio (this computer)"; long names wrap. DOM scan: 0 cropped texts on 16 pages × 2 widths (baseline: 2 places).

## Iteration 15 (own look: Activity, Branches)
- [x] A project page's Branches link opened another project's branches (`ui/views/branches.js:74` ignored the project you came from).
- [x] Branches project and Activity level not in the URL: `#branches?repo=`, `#activity?level=`.
- [x] Log line "retrying a blocked task automatically" did not say which task (`src/runner.ts:722`).
- [x] Phone header: "Ask AI" wrapped onto two lines and the page name was cut to "Ta…" at 360 px when paused; Ask AI stays on one line and the Paused pill hides on phones (Resume already says it).
- [x] Providers chart key cut "LM Studio (this computer)"; long names wrap. DOM scan: 0 cropped texts on 16 pages × 2 widths (baseline: 2 places).

## Iteration 17 (eighth audit round: Settings and Providers)
- [x] Request log "cost today / this month" and Providers "money saved" shown as facts, but they are list-price estimates (`src/pricing.ts` costUsd): now "est." with the source on hover; "money saved" no longer green.
- [x] Provider bar labelled "Spending" while it shows quota left (`ui/views/providers.js` spendBar): now "Quota left".
- [x] Settings import silently dropped unknown keys (`importSettings` returns `ignored`): the notice now names them.
- [x] Computers "N queued / blocked / delivered" links set the filter in code only: now `#tasks?f=...` links.
- [x] Count pill inside a selected (green) filter button had dark digits on green (`.cnt` in app.css): white on a light pill.
- [-] Reset key Undo: the old key never reaches the browser (secrets stay on the server), so there is nothing to restore. Kept as is.

## Iteration 18 (own look: Projects on a phone, task details, Request log keyboard)
- [x] Phone Projects: the table under the cards is now titled "Git status and bulk actions" (desktop keeps "Projects").
- [x] Task-detail dialog names its task in the address while open (`#tasks/<id>`), so a copied link opens that task.
- [x] Closing the task-detail dialog opened from a blocked task's "Open the log" menu threw (`row.isConnected` on undefined, `ui/dialogs/task-detail.js`).
- [x] Request log rows open with Enter or Space and keep focus (`data-refocus` in `ui/shell/render.js`).
- [ ] Engine attempt rows and the usage chart: keyboard access still to check.

## Iteration 19 (ninth audit round, Haiku: Agents, Carte, Ask AI)
- [x] Agents page report rows opened a task by mouse only (`ui/views/team.js` reportRow): now `pressable`.
- [x] Ask AI "Changes" and the file tree stayed stale after an agent turn (`ui/views/ide.js` send): refreshed after each answer.
- [x] Ask AI: a failed backends load was silent and the menu then said "Nothing is ready yet": now a notice says it could not load.
- [x] Ask AI: "1 messages" in the outside-chat tooltip: `plural`.
- [x] Carte: the totals line never updated after the first paint, and an error answer was parsed as a graph: kept current by the polling, `r.ok` checked, "Cannot reach autobots right now" shown.
- [x] Carte nodes keyboard access: Tab to a node, Enter or Space shows its numbers; focus survives repaints (iteration 31).
- [x] (iter 20) Ask AI: background wait re-renders the chat and scrolls to the bottom every 2.5 s (medium).
- [x] (iter 20) Agents "By computer / By project" in the address (`?by=`).
- [x] Ask AI project and chat in the address (iteration 30). Carte selection: still open below.
- [-] Agents empty state with zero computers: this computer is always listed, so the list is never empty.

## Iteration 21 (story round, Haiku: Marie back after a week, Sam on a phone)
- [x] Home said "Idle. Describe a change above" with 3 blocked tasks below: now "Idle: 3 tasks need you below."
- [x] Home "Ideas (N)" counted picked and dropped ideas while the link opens on Under review: now counts Under review.
- [x] Branches had no link from Home: added to the links under the feed.
- [x] Retry all / Retry N in a batch with a project gone off disk sent every retry and showed a raw refusal with a task id: those are skipped with a plain notice to cancel them.
- [x] (iter 23) Away card "N delivered" opens every finished task, not the ones since the last visit: Tasks takes `?since=<ms>`, with a "Show all" bar.
- [x] (iter 22) Task-detail Retry stays disabled until the log loads, with no reason when not retryable (low).
- [x] (iter 22) Tasks "Done" filter also holds cancelled tasks while Home links it as "All delivered": the link now says "All done", like the filter.

## Iteration 24 (tenth audit round, Haiku: Léa connects a provider on a phone)
- [x] A network failure showed the browser's "Failed to fetch" / "Load failed": `api()` now says "Cannot reach autobots. Check that it is still running, then try again." (browser text kept in the error report).
- [x] A pasted provider key vanished when the page was rebuilt (password boxes are not restored by the draft keeper): kept in memory per provider and variable until saved.
- [x] Save and test with nothing pasted did nothing visible: "Paste the key first."
- [x] Subscriptions "Edit list" and "Email settings" Save could be pressed twice and showed no progress: disabled with "Saving…".
- [x] Usage chart tooltip vanished as soon as a finger lifted: stays until a tap elsewhere (one document listener for the page's life).
- [x] "Send test email" explained why it is off only on hover: the reason is shown beside it.
- [x] "needs GROQ_API_KEY in data/keys.json or env" under a provider: "Needs a key: paste it below." (the names stay in the hover text).
- [x] Recent attempt rows on a provider were mouse-only: `pressable`.
- [x] (iter 25) Claude sign-in from a phone: the dialog now says the page opens "on the computer that runs autobots".
- [x] (iter 25) Hover-only definitions on Subscriptions tiles (Used, Using, First runs out, All run out): open on tap below the tiles (`ui/lib/explain.js`, shared with Providers).

## Iteration 26 (story round, Haiku: Karim with a desktop and a laptop linked)
- [x] Tasks filter counts left out the linked computers' tasks listed under them: counted now.
- [x] An offline computer's last known tasks looked live (spinning icon, "Running" badge, no time): dimmed, no spinner, "Last known: Running", and "last seen 2h ago".
- [x] Offline computers showed raw socket errors ("connect ETIMEDOUT 192.168…"): "Not reachable" with the raw text on hover (Agents and Computers).
- [x] "delivered today" (Agents) vs "delivered in 24h" (Computers) for the same number, and the link opened every finished task: "delivered in 24h", linking to the last 24 hours (the `since` filter, whose bar now names the date and time).
- [x] Computers "· loop 3s ago": "· checked 3s ago". Peer task ids moved to the hover text.
- [x] New task on a computer with no projects showed an empty required list: says so and disables Queue task.
- [x] (iter 27) Open a task that runs on another computer: "open on laptop" links to that dashboard's `#tasks/<id>` (its route opens the task panel).
- [x] (iter 27) Server: a peer whose feed call fails kept its old list silently: `feedStale` set, and the list says it could not be refreshed (`test/peers-feed.test.ts`).

## Iteration 28 (eleventh audit round, Haiku: Nadia with 25 projects)
- [x] A vanished folder or a broken clone read as "clean, no upstream", hidden from every triage filter (`src/projectstatus.ts`): now "Folder not found on disk" or "Could not read this clone: …" (tests added).
- [x] "N selected" counted ticked projects hidden by the filter, and Git actions acted on them: only the shown ones count and are acted on; the toolbar says how many are hidden.
- [x] A failed Pull/Push/… on one project had no way to retry it alone: "Try again" on its row.
- [x] The filter's keywords (dirty, behind, ahead, failing) were only in a hover title: now in the placeholder.
- [x] Hiding the column the table was sorted by kept the hidden sort: back to your order.
- [x] Project page: "No tasks yet" did not say why: names the switches that find work and are off (locked ones left out), and opens Automation; a project gone from disk says so and has no New task button.
- [x] Expanded "Changed files" detail stays stale after an action until reopened: re-read when that row's git state moves (iteration 29).
- [x] Raw git output in failure notes: plain sentence with the next step (`src/gitwhy.ts`), git's words under "What git said" (iteration 29).

## Iteration 29 (own look: Projects failures)
- [x] Note lines under a row were cut off on a phone (inside the sideways-scrolling table): they stay in view and wrap.
- [x] "Fetch: fetched", "checked", "Read … Ahead and behind…" were never translated (one joined string): split so each part translates.

## Iteration 30 (own look: Ask AI links)
- [x] A reload or a copied link lost the Ask AI project and chat: `#ide?repo=web&chat=id`; a chat link opens in its own project (or "No project"); a deleted chat says so and shows a new one.
- [x] Carte selection in the address: `#carte?sel=prov:groq` (iteration 31).

## Iteration 31 (own look: Carte)
- [x] "Gratuit"/"gratuit" hardcoded in French on the English Carte: now "Free", translated.
- [x] Selected node had no visible mark: ring on the selected node.

## Iteration 32 (story round, Haiku: Mathieu triages the night on his phone)
- [x] The task dialog every row opens said only "Blocked": it now gives "Needs you to …" and the reason (`ui/dialogs/task-detail.js`).
- [x] A failed merge looked delivered: Home lists it under "Could not merge" with "Merge again" on the row, the note is red in lists and the panel, and the Home badge counts it.
- [x] Blocked reasons were cut to 2 lines on a phone with the rest hover-only: shown in full.
- [x] "Not signed in" fell to "look at what went wrong": "sign in to <engine> on this computer" with the command (test added).
- [x] Timeout advice said "give it more time", which the UI cannot do: "split this task or retry on another engine" and points to "Retry with…".
- [x] Home "N delivered today" was a rolling 24 h linking to all of Done: "N delivered in 24h", opens the last 24 hours (iteration 33).
- [x] Activity was emptied by every restart (the ring was never reloaded from `events.jsonl`): the newest 200 events are read back at start (test added); the chips say "the latest N events" (iteration 33).
- [x] Retry all toast showed a task id: names the task and says how many could not be retried or cancelled (iteration 33).

## Iteration 34 (twelfth audit round, Haiku: Inès reviews ideas, Tom cleans branches)
- [x] A branch git could not compare (timeout, missing ref, no default branch) showed as "Merged", inviting a delete; the failure was also cached: now "Could not check", not cached (test added).
- [x] Dropped ideas had no Veto, so scouts could propose them again once out of their 25-title memory: Veto on Dropped too.
- [x] Ideas heading counted every project while the tabs counted the selected one: same set.
- [x] Reviewer scores were bare numbers: "value 7/10 · risk 3/10 · effort 4/10"; a missing reason showed the word "proposed": "No reason given."
- [x] Branches had no way to see which are safe to clean up: All / Not merged / Merged chips with counts, in the link (`?show=`).
- [ ] Ideas: no approve step before a picked idea becomes a task (needs a new endpoint and a decision on autoQueue: Alex's call).
- [-] Branches: raw git error text on a failed read: checked (iteration 47), git failures are swallowed by `out()` (returns null, shown as "Could not check"); only "no project" and network errors reach the page, both readable.

## Iteration 35 (thirteenth audit round, Haiku: Settings and onboarding, creating a task)
- [x] Esc while the New task request was out, then a resubmit from the kept draft, queued the task twice: in-flight flag at module level, text read-only while out (seen: 1 request for 2 submits).
- [x] Ctrl+Enter skipped the disabled button with no project; server refusals showed English server text: plain translated reasons by code, the project list refreshes on `unknown_repo`.
- [x] No cap on a task description (a pasted log reached a raw 413): 20,000 characters, `too_long` (test).
- [x] "Edit as a new task" overwrote the kept draft silently: Undo gives it back.
- [x] Task titles could end on half an emoji (test).
- [x] Settings import: a non-settings file showed a JSON parser error; a second import doubled saved prompts; counts of 0 were reported as applied then ignored at restart (test).
- [x] Settings About stayed on its skeleton when /api/health failed: error with Try again.
- [-] Skipping setup clears the Settings dot while Setup stays listed: that is what "Skip for now" means.

## Iteration 36 (story round, Haiku: Julie back after 9 days)
- [x] Pruning kept the newest 300 closed tasks and counted a failed merge as closed: a "Could not merge" item could vanish. Never pruned now (test).
- [x] "Since you last looked" counted a failed merge as delivered: own chip, jumps to the section (test).
- [x] Durations had no day unit ("attempt 1 · 218h 05m"): "9d 2h", fr "9 j 2 h".
- [x] The card squeezed its sentence to one word per line on a phone with three chips: chips wrap under it.
- [x] Tasks stuck for days (running, queued) looked like fresh ones: rows now carry the watchdog's stalled and long-queued findings (iteration 37, test).
- [ ] Rejected (iter 109): a "Show N more" cap on Home "Needs your attention". The list is already grouped by cause in folds, with Retry per group; a cap would hide ticked rows from the batch bar.
- [-] Activity chart from 120 events: already labelled "the latest N events" (iteration 33).

## Iteration 38 (fourteenth audit round, Haiku: Providers, Subscriptions, Statistics)
- [x] A spend cap of 0 counted as reached at once: engine "exhausted" until next month. Caps must be above 0 (test).
- [x] Statistics token total shown as measured when some calls were estimated: "~" and "partly estimated" (test).
- [x] Providers "Share of" (calls, tokens, failures) was lost on reload: `#providers?share=`, and the link opens the charts (test).
- [x] Usage text built in English on the server (`src/usage.ts` estimateSpend, `src/spend.ts` notes) stayed English in French: catalog patterns for every form the line takes ("nothing sent in 24 h · no published limit", "~12k tokens (est.) · 3 calls in 24 h", spend notes), checked with `tr()` in the browser. Tooltips (multi-line) still English (low).
- [ ] "Money saved" uses hard-coded OpenAI list prices with no as-of date (low).
- [ ] Subscription week chart: the dashed projection has no "projected (est.)" label on the chart itself, only in the tooltip (low).

## Iteration 39 (story round, Haiku: Hugo reviews a delivered task and his goals)
- [x] A goal whose project errored at planning read "Done 100%": "Needs you" (test).
- [x] Pruning dropped a goal's delivered tasks, so an old goal read 0/3 with rows "queued": a goal's tasks are kept (test).
- [x] A goal with nothing planned showed a full green bar: "No task was needed."
- [x] Changes: "Could not read the change" stuck until the task changed: Try again.
- [x] Task output re-read every 1.5 s after the task finished: once per change of the task.
- [x] Changes built every line of every file up front: a file's patch is built when its fold opens, 2,000 lines first (iteration 40).
- [x] The task panel rebuilt itself in a loop while Changes was open (a `<details>` drawn open fires "toggle", which redrew it): 4,224 rebuilds in 3 s, now 2; live updates redraw it only when what it shows changed (iteration 40).

## Iteration 41 (own look: idle scan of 16 pages)
- [x] The relative-time clock rewrote every label every second, even unchanged, each through the translator: Activity 820 nodes added in 6 s idle, now 63; Branches 263, now 29.
- [-] Branches, Requests and Carte poll every 2 s while open: live views, answers are cheap (`since` signature on Branches).

## Iteration 42 (own look: axe-core, WCAG 2 A and AA, 16 pages, light and dark)
- [x] Colour contrast under 4.5:1 on status chips and project tags (light 5 pages, dark 7), on selected segments in dark (4.07) and on the count inside a green button (3.0): 0 failures in both themes now.
- [x] Providers: Test now and Install now moved out of the row `<summary>` (iteration 46). axe: 0 violations on every page, light and dark.

## Iteration 43 (fifteenth audit round, Haiku: Sofia, keyboard only, command box and Go to)
- [x] "Queued: <title>" hid which project a guess picked: "Queued in <project>: <title>".
- [x] No model connected: queued as written in silence; now said in the notice (test). Same when the model's answer is unusable.
- [x] /api/intake had no length cap: 20,000 characters, `too_long` (test).
- [x] Enter during input-method composition sent the text (command box, answers, Go to).
- [x] Go to: "View" and "Task" untranslated; results silently cut at 12: "12 of 130 · Keep typing to narrow it."
- [x] Command box: with the project picker open, a new Enter did nothing and focus stayed in the text box: Enter re-checks, the picker and questions take focus, Esc cancels (iteration 44). Found on the way: every live update redrew the questions card and wiped typed answers; drawn once per card now.
- [x] Tasks and Projects filters lost the cursor on every live update; search and filter boxes get focus back by name (iteration 45).
- [x] A failed /api/route call showed "Could not tell from your text": "Could not check which project this is. Pick one." (iteration 44).
- [-] Confirm before queueing a guessed project: naming it in the notice with Open covers it without slowing every send.

## Rejected
- [-] Rename "Carte" to "Map" in nav: label change is fine but the agent also hinted at route changes; skipped unless the label alone is clearly better.
- [-] Make row clicks open the drawer instead of the detail dialog: large behaviour change across every list, needs Alex's call.

## Iteration 47 audit (Haiku, six views)
- [x] Ask AI lost a message refused before the answer started; Enter while answering gave no feedback.
- [x] Carte totals capped at the last 300 requests (header and caller nodes now from the day totals).
- [x] Carte empty day had no next step; details panel covered the callers on phones.
- [x] Team "need you" capped at 5 in Reports; Computers "delivered in 24h" link unbounded; Paused shown in the running colour.
- [x] Ideas with no project said "Resume scouts"; Request log app filter not in the link.
- [x] Carte showed "Free" for a provider whose model has no price: "No price" now, Request log too (iteration 49).
- [x] Ideas list capped at the newest 40 with no note: says "Showing the newest 40 of N" (iteration 48).
- [ ] Ideas "Highest score" sorts only the newest 40 (server would need to send the top-scored too) (low).
- [-] Request log offline marker: covered by the header's Reconnecting pill and the lost-connection banner (iteration 49).
- [x] Ideas tab chosen automatically is now in the link (iteration 48).
- [ ] Team: blocked work on an offline computer drops out of the headline (check peer data retention first) (medium).

## Iteration 50 audit (Haiku: Home, Tasks, task panel)
- [x] Task panel and row menu offered Retry for a task whose project is gone (server 409).
- [x] Tasks bulk Retry did not skip gone-project tasks (Home did).
- [x] Task panel closed silently when its task was pruned from history.
- [x] Retry with a new request had no length limit.
- [x] Cancelling a running task offers Undo that queues it again (iteration 53).
- [x] Select all on Tasks: "100 of 150 selected" and "Select all 150" (iteration 52).
- [x] "Delivered in 24h" now excludes merge-failed everywhere, like the away card (iteration 51). The Done list still shows delivered and cancelled, by design (its label is Done).
- [x] Task log dialog: 15 s for finished tasks, logs capped at 200 kB per attempt (iteration 51).

## Iteration 54 audit (Haiku: Projects, project page, goals)
- [x] Goal "Done" with a cancelled or merge-failed task; failed goal spinning forever with "No task was needed."
- [x] Automation "N of 6 on" counted switches locked off.
- [x] Projects table hid tasks that need you (blocked): "N need you" in Open tasks, filter word "blocked".
- [x] Goal planning can be stopped (iteration 58). A goal for one project: not done, a task from the Home box covers it.
- [ ] Renamed default branch is never picked up (origin/HEAD trusted) (medium, needs network on a read path).
- [x] Projects sort and filter in the link (iteration 55).

## Iteration 56 story round (Haiku: first run, stop spending, new computer, notification)
- [x] Pause looked like it stopped running work; spend caps with no figure looked enforced; import gave no restart path; export hid that folders are left out; notification copy; Windows PATH restart hint.
- [x] Provider on/off from the dashboard (iteration 57).
- [ ] Notifications cannot work on Android (needs a service worker showNotification) (medium).
- [ ] Spend caps need a hand-edited spendUsd; no automatic spend source for Claude/Codex/Antigravity (large).

## Iteration 59 audit (Haiku: Ask AI, Home command box)
- [x] Draft followed you to another chat; "Edit and resend" only copied; diff turned into the file; deleted file error after every answer; false "no files were changed"; huge files read whole; command box dropped edits made while questions were open.
- [x] Two chats answering at once: per-chat streaming and Stop (iteration 61).
- [x] Ask AI chat search and chats in Ctrl K (iteration 60).

## Iteration 62 audit (Haiku: adversarial read of the API routes)
- [x] Broken keys.json or subscriptions.json overwritten on save; BOM files ignored; duplicate projects in a git job; `/apply` ok for wrong states; `.GIT` guard; async FileError 500; negative budget deleted the cap.
- [x] Double-submitted tasks and goals made once (10 s window), goal length cap (iteration 63).

## Iteration 64 story round (Haiku: Priya, local model only)
- [x] Setup called a stopped Ollama ready; Ask AI offered it; Providers silent on what local servers need; raw engine names.
- [x] Home box says no model answered when the provider was unreachable (iteration 65).
- [ ] LM Studio auto-load uses the placeholder model id when none is picked, so nothing loads (medium, load path).

## Iteration 66 audit (Haiku: performance of the state push)
- [x] Idle view rebuilds every 5 s (measured 3 in 16 s, now 0): clock, machine load, ops and log, provider buckets left out of the rebuild signature.
- [ ] LM Studio auto-load uses the placeholder model id when none is picked (needs a real LM Studio to verify; left).
- [ ] Heartbeat sends the full state every 5 s (about 140 KB in the sandbox): send it only when it changed or every 30 s (medium: polled data like git status rides on it).
- [x] Vetoed ideas capped at the 100 most recent per frame (iteration 67).
- [x] Goals capped at the newest 100 plus any planning (iteration 68).
- [ ] Attempts per task are not capped (low; capping changes the task history).
- [-] Rejected: module timers in a hidden tab (browsers throttle them already).
- [ ] state.json rewritten with fsync up to ~6 times a second while busy (medium).

## Iteration 70
- [x] Providers: "Connected 3" while all three rows said "Can't reach the server" (seen in my own screenshot): heading "Your providers", count "answering/listed".
- [x] (iter 71, Haiku audit of Statistics and AI accounts) Engines table cut its last column on a 390 px phone; charts shrank labels to about 5 px: charts keep 600 px and scroll, labels 15 chart units.
- [x] (iter 72) Headings with a note squeezed title, note and buttons into columns on phone (AI accounts): note wraps under the title on phone; Refresh hidden with no account.
- [x] (iter 73) Chart per-day values only in SVG hover titles: a readout under each chart, set by tap, hover or arrow keys.
- [x] (iter 74) Token chart with no tokens showed a unitless 0 to 1 axis: a line saying calls reported no token count.
- [x] (iter 74) Quality chart end labels overlapped each other and the last day label: pushed apart and kept above the axis.
- [-] (iter 71 audit) "Statistics buried under the Event log": Activity is the event page by design; #stats lands on it. Left.

## Iteration 75 (Haiku morning-review journey, phone and laptop)
- [x] Task details showed "Queued null" (replaceChildren wrote a null child as text) (`ui/dialogs/task-detail.js:98`).
- [x] Queued tasks whose engine keeps failing wore a calm green "Queued": amber "Retrying" badge, and the details show the last reason.
- [x] (iter 76) A "Retrying" task can move to another engine from its menu (useEngine, no retry).
- [ ] "Stopped N times" differs between the row (task count) and the attempt line (count at that attempt) (low).
- [x] (iter 77) Provider "retry in 3600 seconds" quoted hours later read as live: "(last try 6h ago)" after the reason.
- [-] (iter 76: old sandbox data from before the 400-char cap; current code keeps the cause) Long provider errors cut at the end.
- [ ] Phone Projects: a 17-column table as the main content (medium; large change).
- [-] "Approve all" on phone: unverified scope; left until checked.

## Iteration 78 (Haiku QA of the chat page, phone with touch and laptop)
- [x] Phone: the side list ran under the tab bar (last Files rows hidden, a tap there changed page): panel height and page padding fixed.
- [x] The open file was not in the address: `&file=`, restored on reload and rebuild.
- [x] Phone tap sizes: + per project 40 px; Changes and Files headers taller.
- [x] Missing fr/es keys: "Message…", "No changes yet.", welcome texts.
- [x] (iter 79) Back leaves the chat page: chat to chat now pushes an entry; Back and Forward step through chats.
- [x] (iter 79) Switching chats A to B to A landed at the bottom of A: reading position kept per chat (and across Back).
- [x] (iter 79) Phone drawer closes with Esc (focus back on its button); unused scrim removed.
- [x] (iter 79) Chat search no-match offers "Clear search".

## Iteration 80 (Haiku audit of Ideas and Team, phone, laptop, dark)
- [x] Team said "All quiet" while paused with 6 queued: "Paused, 6 queued" / "6 waiting to start".
- [x] Vetoed count and cap line used the all-projects total under a project filter.
- [x] French "Voir la file" re-translated to "Voir la fichier" by the "{0} file{1}" pattern: known translations are left alone.
- [x] "need you" and "delivered" chips 36 px on touch screens.
- [x] (iter 81, part) Team: a "N queued" chip opens the queue in run order; picked ideas still do not show their task's place (medium).
- [x] (iter 93) Picked ideas show their task state and place in line ("#3 in line").
- [x] (iter 81) Daily scout limit: empty state says when scouts start again; rows "Held by the daily limit".
- [ ] Ideas page: header Resume (runner) next to "Resume scouts" (low).
- [x] (iter 81) Empty Ideas tab links to the tab that has ideas.
- [x] (iter 82) Home "Up next" was sorted by last change, not by run order: server sends `upNext` from the shared `runOrder` comparator.

## Iteration 83 (Haiku keyboard-only audit, every page)
- [x] HIGH: Tab was trapped on the header status pill on every page (`pill.onkeydown` expression body returned false).
- [x] KPI tiles had the same handler bug; now Enter and Space open them.
- [x] Providers leaderboard rows: focusable, Enter pins the provider across every chart.
- [x] Selected Appearance option had no visible focus ring.
- [x] New task dialog: focus stays inside (native modal; checked iter 109 with 30 Tab presses).

## Iteration 84 (Haiku audit: returning user in the morning, laptop and phone)
- [x] Paused runner showed "Retrying" and a red "Waiting for 6h" on queued tasks: now "Retry on resume", no alarm.
- [x] "(last try X ago)" wrapped and split its parenthesis: moved to the meta line.
- [x] New task dialog focus escape: not a bug, showModal makes the page inert.
- [x] (iter 85) Home away card hid nights where tasks only kept failing: now counts them ("N tasks kept failing").
- [x] (iter 86) Activity "errors 0" while 14 attempts failed: attempts tile says "all failed"; errors tile is "errors logged".
- [x] (iter 89) Activity success rate now from attempts (did not fail / ended).
- [x] (iter 87) Phone touch targets: 132 under 32px to 4 (checkboxes at 24px), with invisible overlays on touch screens.
- [x] (iter 88) Phone Projects: Git table behind a "Git status and bulk actions" heading.
- [x] (iter 103) Settings dot: the whole row now carries the reason on hover, with the count ("3 providers are failing"). Sidebar Home count already had a title.

## Iteration 90 (Haiku audit: power user, 1500 tasks over 40 projects, 1440 px, shares links)
- [x] Tasks and Ideas sort was only in localStorage: now `sort=` in the link.
- [x] Home and project "N more" was plain text: now opens the matching Tasks list.
- [ ] Rejected: a bare `#tasks` link resets remembered filters (remembered choices are a design rule; any filter in a link wins).
- [x] (iter 91) Projects table: Project column sticky, Version and Pushed hidden by default (1588 to 1454 px).
- [ ] Rejected (iter 91): Tasks "Show all". 1500 rows is about 54,000 nodes rebuilt per update and keystroke; search and filters are the way in.
- [x] (iter 92) "/" focuses the page search, or opens Tasks with the filter focused.
- [ ] LOW: Tasks search rebuilds the whole view per keystroke (40 ms median at 1500 tasks, under budget).
- Measured: render(true) at 1500 tasks: home 6.7 ms, tasks 40 ms, done 26.5 ms, activity 12.9 ms, projects 6.2 ms. No cropping found.

## Iteration 94 (Haiku adversarial QA: offline, failing stream, failing or hanging writes, double clicks; writes faked in the browser)
- [x] HIGH: double click on a row Cancel cancelled two tasks (row moved, second click hit the neighbour). Fixed; Pause and Approve all deduped too.
- [x] (iter 95) Stream-only failure no longer flaps; the screen says live updates are blocked.
- [x] (iter 96) Garbled first /api/state no longer hangs the loader; it errors and recovers from the stream.
- [x] (iter 97) Projects status failure: cells already show "–" with the message; the malformed case now shows its message too (iter 96 readJson). Checked with the QA script.
- [x] (iter 98) MEDIUM: hanging writes showed no progress: the header busy bar element was missing (restored), and a write unanswered after 3 s now says it is still waiting.
- [x] (iter 101) A 401 now says why: the token stopped working (after a good answer) or this copy is shared and where the token lives. Empty Pause button hidden.
- Verified OK: 20 s offline on Home and Tasks shows the lost screen in ~3 s and recovers without a reload.

## Iteration 99 (own look: French UI scan, every page, desktop and phone, details opened)
- [x] HIGH: one-word patterns swapped single words inside English sentences ("this projet’s task fichiers", "Objectifs you type…", "waiting pour LLM7"). Now weak: whole or nothing.
- [x] Text box aria-label and placeholder never translated (TEXTAREA skipped whole).
- [x] Known sentences with a "." added, multi-line tooltips, comma lists of names now translate.
- [x] "1.75 hours" on the reliability chart: now "105 minutes".
- [x] ~45 fr/es keys: project status tips, provider limit tips, Activity labels, onboarding, switches.
- [x] (iter 100) Activity log lines: 18 patterns for the common lines (new task, attempt, retry, queue wait, scouts, merge, deploy, ideas).
- Measured: flagged English lines in French 91 to about 25 (rest: provider errors, task titles, starter prompts by design).

## Iteration 102 (own look: Activity in French, before emailing; not proud of the first screenshot)
- [x] Activity page headings, tiles, operation kinds and counts untranslated: ~55 fr/es keys; counts translated in code.
- [x] "no tâche en cours": patterns now sort by fixed text, so "no task running, {0} queued" beats "{0} task running, {1} queued".
- [x] Attempt outcome lines ("engine-error: … (title)") half translated: a pattern that starts with fixed text now wins over one matching inside it. Checked: no other catalog sample changes.
- [ ] LOW: watchdog "N queued but every engine is out (…)" line stays English (long, built from engine reasons).

## Iteration 104 (Haiku screen-reader audit, 13 pages, desktop)
- [x] HIGH: task status changes silent: announced through one polite region (finished, failed or needs you, needs approval).
- [x] HIGH: connection and runner changes silent: each kind of pill change is announced once.
- [x] MEDIUM: no h1: the current breadcrumb is the h1.
- [x] MEDIUM: decorative icons read as unnamed images (about 120 on Activity): aria-hidden by default.
- [x] LOW: pill ignored Space.
- [ ] Rejected for now (iter 105): Providers leaderboard rows as role=button. The row toggles a highlight shared by every chart through [data-s]; moving it into a cell means reworking povFocus and the row styles, for a gain limited to table navigation.
- [x] (iter 105) Goal list items are pressable (Tab, Enter, Space).
- [x] (iter 105) Grip column header says "Reorder" to screen readers (thead th are column headers already, no scope needed).
- Verified OK: no unnamed controls on any page; toasts use role=status/alert; charts named.

## Iteration 106 (Haiku persona: Émilie, French, phone, commuting; 5 goals)
- [x] HIGH: provider names ran under "Tester maintenant" on phones: the button is its icon alone there.
- [x] HIGH: blocked note said 'Use "Retry with…"' but the row had no such action: the row ⋯ menu offers it; the note says where.
- [x] HIGH: Ideas repeated "Scouts are paused" (banner, 3 agent rows, empty state): agents hidden while paused, empty state says "No ideas yet".
- [x] MEDIUM: engine notes English ("not signed in", "N tasks waiting for an engine", "Paused: …", "Back any moment").
- [x] (iter 107) Task details: Retry shows only once a task has stopped (it was greyed with no reason on queued and inbox tasks), and Cancel task is there while the task can still run (stays open with the reason if the runner refuses).
- [x] (iter 108) Activity: the rate tile says "of attempts worked" (it read as contradicting "Just finished 25", which counts operations).
- [ ] Rejected (iter 108): the Home send button names what will happen (Send, Queue task, Ask question, Plan it) on purpose; the saved-prompts select has an aria-label and its first option reads "Saved prompts".
- [ ] LOW: phone header title truncated ("Id…") next to Ask AI, the pill and Pause (page h2 repeats the name, so low).
- Measured: goals completed 4 of 5 (Ideas had no ideas in the sandbox); taps 1 to 4 per goal.

## Iteration 109 (Haiku journey: reviewing delivered work in the morning)
- [x] Task details showed nothing of a delivered task's result: added a Result block (where it landed, PR, files, checks, screenshot) and See the changes, which opens the panel with Changes unfolded.
- [x] `.btn { display: inline-flex }` beat the `hidden` attribute: hidden buttons (task details Retry/Cancel, connection Retry now) still showed. Added `.btn[hidden]`.
- [x] Task details dialog half English in French (Prompt, Status timeline, Logs, Download result...).
- [ ] MEDIUM: nothing helps undo a merged task. Idea: a "Copy revert command" in the panel's Merged fact (copy only; check merge commit vs squash first).
- [ ] MEDIUM: "Open pull request" only after drafting PR text (ui/views/task-diff.js). Offer it straight away, with the title as body.
- [ ] LOW: Edit as a new task does not say it follows up the delivered one ("Follow-up: " prefix).
- [ ] LOW: Tasks rows do not show that a delivered task has a screenshot.
- [ ] Rejected: confirm before Merge to main. It is an explicit, labelled action that rebases and re-runs the checks; design rule is undo over confirm.
- [ ] Rejected: Done filter mixes delivered and cancelled. Said in its empty hint and used by the away card; changing it breaks remembered filters.

## Iteration 110
- [x] Open pull request offered next to Draft PR text (title only, no description: the request can be private).
- [x] French catalog typography: 150 straight apostrophes, 145 plain spaces before ":", 56 spaces before ; ? !, 15 « » pairs (values only, keys untouched).
- [ ] LOW: the Home placeholder example names a real project ("vvd"); maybe make it generic (ask Alex, it may be on purpose).
- [x] (iter 111) Undo a merged task: "Undo this change" in the panel menu opens New task prefilled with a revert request (ui/lib/revert.js, test/revert.test.ts). Chosen over a copyable git command because merges are squash, fast-forward or merge commits.
- [x] (iter 112) Delivered rows say "N screenshots".
- [ ] Rejected (iter 112): a "Follow-up:" prefix on Edit as a new task. The old request asks for the change again; a prefix does not tell the agent which part to keep, and the user edits the text anyway.

## Iteration 113 (Haiku journey: engines out of quota overnight)
- [x] HIGH: the task first in line collected every hit of a real usage cap (30-minute holds) and was blocked after about 3.5 h as "stopped 7 times in a row"; the counter also never reset. Now a hit counts only when the engine worked for something else since the task's last hit, any normal outcome clears it, and a day of hits blocks anyway (src/limithits.ts, test/limithits.test.ts).
- [x] (iter 114) Header pill says Waiting (amber) when every engine is out; tooltip has the reason and the time engines return; click opens Providers.
- [x] (iter 115) Tasks selection bar: Move to… (ready engines) loops the per-task retry_with_engine. Also: queueStatus now says its kind, so the header pill reacts to engines only, not to the inbox.
- [ ] MEDIUM: the away card does not say engines were out and came back.
- [ ] MEDIUM: the 30-minute hold ignores the reset time the CLI prints (parse "resets at"; risk of holding too long if misparsed).
- [ ] Unverified: an account whose usage poll fails keeps reading as available (accounts.ts:578). Needs a closer look before acting.
- [ ] Rejected: dropping the paid api engine from the default order. It is a cost choice for Alex, not a bug; it only runs when a key is set.

## Iteration 116-117 (Haiku journey: per-project delivery and approval)
- [x] HIGH: deliver "pr" without gh, or with gh pr create failing, recorded delivered "pr" with no URL, so the task read "PR open". Now "branch" (src/attempt.ts, test/runner-nogh.test.ts; the test fails before the fix).
- [x] MEDIUM: the Merge switch tooltip ends with what the project does now (merge, pull request, branch).
- [ ] HIGH: no UI to choose pull requests per project (only Merge on/off; "pr" is config.json only). Needs a stored per-project mode and its precedence over config: a design choice, ask Alex.
- [ ] HIGH: no per-project "wait for my approval" (autoqueue is global). Needs a new switch threaded through runner, scouts, goals and CI tasks.
- [x] (iter 118) Task details of an open task say where its change will go; inbox tasks get Approve in the dialog.
- [x] (iter 118) Approve all shows its count; across projects the tooltip names each project and count.
- [ ] LOW: no Settings control for the global deliver or autoqueue.

## Iteration 119 (Haiku review of the code shipped in #169 to #174)
- [x] HIGH: a sign-in hold (limitUntil + loginNeeded) took the "engine worked" branch: it marked the engine as working and cleared the task's run of hits.
- [x] MEDIUM: the 24 h ceiling blocked tasks waiting out a weekly cap. Hits now also count when the attempt ran 2+ minutes (a capped CLI refuses at once); the last-resort ceiling is 8 days.
- [x] LOW: engine errors (failed starts) no longer prove an engine works.
- [x] LOW: See the changes left focus on a row behind the panel.
- [x] (iter 120) Watchdog also flags a branch whose pull request was never opened (reason says install gh or gh pr create failed).
- [ ] Rejected (iter 120): the page cannot tell reliably whether gh is installed (ciGh is "unknown" with CI off); the attempt reason already says "install gh".
- [ ] Deferred (iter 119): away card line for engines that were out; needs a server event, moderate gain.

## Iteration 121 (Haiku journey: goals)
- [x] HIGH: a goal with a blocked task read "In progress" while others ran; blocked or failed-merge tasks now make it "Needs you" (src/views.ts rollup, test updated: cancelled tasks still do not interrupt a running goal).
- [x] HIGH: no way to stop a goal's remaining work: "Cancel the rest" on the goal card (waiting and blocked tasks; running ones finish; Undo).
- [ ] HIGH: goal vs single task is a regex on "all/every ... projects"; "Add dark mode to the whole site" becomes one task in one project. Consider a "Plan across all projects?" chip (design choice).
- [x] (iter 122) Goal card says "n of m projects planned" while planning.
- [ ] MEDIUM: a done goal has no summary of what changed.
- [x] (iter 122) The "goal" label on a task row names its goal in its tooltip.
- [ ] LOW: only the newest 30 goals are sent, with no "30 of N".

## Iteration 123 (Haiku audit: Ask AI)
- [x] HIGH: a failed question was lost (the box is cleared on send) with no retry: Ask again on a turn with no answer drops it and asks the same question.
- [x] MEDIUM: an error after some answers arrived was hidden; it now always shows.
- [x] MEDIUM: why each model failed was only in a tooltip; listed under the card when nothing answered.
- [x] MEDIUM: no path from an answer to work: New task in the answer footer prefills the question and the answer.
- [x] LOW: "1 modèles sur 1 ont répondu": reworded fr and es to "Modèles ayant répondu : 1 sur 1".
