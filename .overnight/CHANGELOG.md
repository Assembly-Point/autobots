# Overnight changelog

## Iteration 1
- fix: no stray "null" under the sidebar project list.
- fix: the header status pill shows its dot again (desktop).
- fix: Settings section tabs wrap on a phone instead of being cut off.
- fix: Subscriptions no longer says "not soon" in green before any subscription has reported.

## Iteration 2
- feat: queued rows say "Waiting for an engine" instead of repeating the full engine list; the Home banner keeps the detail and links to Providers.
- fix: the Agents card says "Waiting for an engine before the next task." instead of "Starting the next task…" when nothing can start, and "No agent working" instead of "All quiet in 0 projects" when tasks need you.
- feat: Send with an empty box says "Describe the change first." and puts the cursor there; New task refuses blank text.
- feat: the New task dialog keeps what you typed across Esc, Cancel and a reload, until the task is queued.
- fix: `POST /api/tasks` answers `unknown_repo`, `empty_prompt` and `unknown_engine` instead of a generic `error`, and no longer queues a task for an engine that does not exist.
- fix: the waiting-for-an-engine banner only shows on a project page when that project has queued work.

## Iteration 3
- feat: Home opens with "Since you last looked 3h ago" and chips for what was delivered and what waits for you, when you come back after 30 min or more (dismissable; counts only while the tab is visible).
- feat: cancelling a queued task from the task panel can be undone from the notice, like from a row.
- fix: the Projects filter says "Filter projects" instead of a cropped list of keywords (they moved to the tooltip).
- fix: the attention dot on a Settings section is read out by screen readers ("a provider is failing").

## Iteration 4
- fix: "Skip for now" in Setup says "Skipped for now" (not "Setup finished") and Setup stays in Settings until every step is done.
- feat: a merged task's Changes show the merged commit instead of "the branch is gone".
- fix: paused scouts say "Paused" instead of "waiting for the next pass".
- feat: deleting an Ask AI chat can be undone.
- fix: Branches says when a refresh failed and how old the graph is; "1 newest commit".
- feat: Activity, Branches, Computers rows and Home screenshot cards open with Enter or Space; Activity remembers its filter on reload.
- fix: 10 French and Spanish gaps (model list, PR text drafting, diff states, project tag).

## Iteration 5
- feat: the task panel takes keyboard focus when it opens and gives it back to the row when it closes.
- feat: when Ask AI cannot explain a blocked task, the panel shows what the runner recorded instead of only the error.
- fix: Providers lists working providers first once one works; the add chips follow under "Add another".
- fix: a refused action on another computer's task frees its button again.
- fix: Enter in Ask AI while an answer is coming says so instead of doing nothing.
- fix: engine errors keep up to 400 characters (was 160, which cut the cause and the task title).

## Iteration 6
- perf: Tasks draws 100 rows at a time with "Show N more of M"; a new filter, project or search starts from the first page.
- fix: the Projects Git menu no longer stays on "Working…" when the runner restarted or stopped answering (gives up after ~30 s with a notice).
- fix: another computer's Projects says it did not answer and retries every 10 s, with "Try again now", instead of a skeleton forever.
- fix: a failure while checking a reported outside fix is logged on the task.

## Iteration 29
- feat: a failed Git action says what happened in plain words and what to do next; git's own message is one tap away.
- fix: an open "Changed files" list refreshes after a commit, pull or push.
- fix: the line under a project's row is readable on a phone; the Projects notes are translated.

## Iteration 30
- feat: Ask AI keeps the project and the chat in the address, so a reload or a copied link opens the same conversation.

## Iteration 31
- feat: Carte nodes work with the keyboard (Tab, Enter) and the selected node is marked and kept in the link.
- fix: Carte says "Free" in English instead of "Gratuit".

## Iteration 32
- feat: a failed merge is listed on Home under "Could not merge" with a Merge again button.
- fix: the task dialog says why a task is blocked; full reasons on a phone; sign-in and timeout advice you can act on.

## Iteration 33
- fix: Activity keeps its events across a restart.
- fix: Home "delivered in 24h" opens those tasks; Retry all names the task that could not be retried.

## Iteration 34
- fix: a branch git could not check says "Could not check" instead of "Merged".
- feat: Branches filter by state (Not merged, Merged); Dropped ideas can be vetoed; reviewer scores out of 10.
