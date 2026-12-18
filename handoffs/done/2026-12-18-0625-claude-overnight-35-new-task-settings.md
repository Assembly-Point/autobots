---
status: done
---
# Overnight loop, iteration 35: New task dialog and Settings

- **Agent:** claude (Opus 5.5), audits by two Haiku subagents
- **Asked at:** 2026-12-18 06:20
- **Finished at:** 2026-12-18 06:45

## Asked
Thirteenth audit round: Settings and onboarding, and creating a task.

## Plan
- [x] New task: Esc during the request then a resubmit queued the task twice (module-level in-flight flag, read-only text while out)
- [x] New task: Ctrl+Enter with no project; server refusals in plain, translated words; a removed project refreshes the list
- [x] New task: 20,000 character cap on client and server (`too_long`, test)
- [x] New task: "Edit as a new task" replaced the kept draft with no way back: Undo
- [x] Titles never cut an emoji in half (test)
- [x] Settings: import of a non-settings file says so; import twice does not duplicate saved prompts; counts under 1 are refused (test)
- [x] Settings: About retried nothing when the version read failed: error and Try again
- [x] Playwright in the sandbox, with the request held 800 ms

## Decisions
- Skipping setup hides the Settings dot while the Setup section stays listed: that matches "Skip for now", so left as is.

## Files touched
`ui/dialogs/new-task.js`, `ui/views/settings.js`, `src/routes/tasks.ts`, `src/settingsfile.ts`, `src/util.ts`, `test/server.test.ts`, `test/util.test.ts`, `test/backlog.test.ts`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
New task never queues twice, explains refusals and can undo a replaced draft; Settings import and About fixes.

## Retro
- Duration: 25 min. Verified how: unit and route tests, Playwright with a slowed POST (1 request for 2 submits), screenshots.
- Wasted time on: nothing notable.
- Faster next time: the dialog modules can be opened straight from `import('/dialogs/…')` in Playwright.
- Perfect? yes. Follow-up: none.
