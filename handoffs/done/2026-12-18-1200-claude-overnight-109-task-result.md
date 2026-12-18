---
status: done
---
# Overnight 109: task details show a delivered task's result

## Asked
Overnight loop (Alex): keep improving the dashboard. This iteration: a Haiku journey audit of "reviewing delivered work in the morning".

## Plan
- [x] Haiku audit of the review journey (Home Delivered, Tasks, task details, panel)
- [x] Result block in task details for delivered tasks, See the changes opens the panel on Changes
- [x] Fix `.btn` beating the `hidden` attribute (Retry and Cancel showed on finished tasks)
- [x] Translate the task details dialog (fr, es)
- [x] Look at it: desktop English, phone and desktop French, merged / PR / branch-only tasks

## Decisions
- The diff stays in the panel; the dialog only summarises and links to it (`openTask(id, { fold: 'changes' })`).
- `.btn[hidden], .btn.sm[hidden]` rather than a global `[hidden]` rule: some views show `[hidden]` elements on purpose (`.ide-title` on phone).
- French keeps "pull request", as the rest of the catalog does.

## Files touched
ui/dialogs/task-detail.js, ui/panels/drawer.js, ui/app.css, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
Task details: a delivered task shows its result first (where it landed, files, checks, screenshot, See the changes); hidden buttons really hide.

## Retro
- Duration: about 40 min.
- Verified how: typecheck, lint, full suite (1024 pass, 0 fail); Playwright screenshots of three injected delivered tasks (the sandbox has none) at 1366 and 390 px, English and French; a blocked task still shows Retry and Cancel.
- Wasted time on: the sandbox replaces injected tasks on its next state push; pass the task object instead of looking it up.
- Faster next time: QA hidden controls with `:visible`, never the `hidden` property.
- Perfect? yes
- Follow-up: revert helper and direct Open pull request are in .overnight/BACKLOG.md.
