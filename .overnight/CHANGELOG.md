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
