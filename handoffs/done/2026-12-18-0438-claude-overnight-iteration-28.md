---
status: done
---
# Overnight loop, iteration 28: many projects

- **Agent:** claude (Opus 5.5), audit by a Haiku subagent
- **Asked at:** 2026-12-18 04:29
- **Finished at:** 2026-12-18 04:39

## Asked
Eleventh audit round: Projects table, bulk actions, project page.

## Plan
- [x] Missing or unreadable clones report an error (server, with tests)
- [x] Selection and bulk actions follow the filter
- [x] Try again per failed row
- [x] Filter keywords visible; hidden sort column reset
- [x] Project page explains an empty list; removed project has no New task

## Decisions
- Ticked rows hidden by the filter stay ticked (clearing the filter brings them back) but are never acted on.
- Locked switches (e.g. CI without GitHub) are not named as the reason: the user cannot turn them on.

## Files touched
src/projectstatus.ts, test/projectstatus.test.ts, ui/views/projects/table.js, ui/views/projects/bulk.js, ui/views/project.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Projects: errors for broken clones, bulk follows the filter, Try again, filter keywords, empty project explained.

## Retro
- Duration: 10 min
- Verified how: server tests, Playwright with intercepted git requests and injected state.
- Wasted time on: the lost-connection notice comes back after the first hide when /api/events is aborted.
- Faster next time: hide it in a short loop before screenshots.
- Perfect? no (Try again not exercised live)
- Follow-up: none required
