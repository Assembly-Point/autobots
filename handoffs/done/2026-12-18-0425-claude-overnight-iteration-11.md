---
status: done
---
# Overnight loop, iteration 11: honest status lines

- **Agent:** claude (Opus 5.5), Haiku auditor
- **Asked at:** 2026-12-18 04:25
- **Finished at:** 2026-12-18 05:30

## Asked
Sixth audit round (Ideas, a new user's first hour on a phone) and its top fixes.

## Plan
- [x] Approval waits apart from the queue on Home and project pages
- [x] Paused project: say so, offer Resume
- [x] Phone project counts in words
- [x] Ideas notice when idea generation is off everywhere
- [x] Projects toolbar count crop
- [x] Ideas tab and project in the link (iteration 12)
- [x] Polite change requests in the top box are work (iteration 13)

## Decisions
- `statusLine` takes `{ project, paused }` so Home and the project page share one wording.

## Files touched
ui/views/home.js, ui/views/project.js, ui/views/ideas.js, ui/components.js, ui/app.css, ui/lib/listurl.js, ui/lib/cmdmode.js, ui/shell/command.js, ui/shell/render.js, ui/panels/drawer.js, test/listurl.test.ts, test/cmdmode.test.ts, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Approval waits, paused projects, phone counts, Ideas off notice, toolbar crop.

## Retro
- Duration: 35 min
- Verified how: Playwright with injected state, screenshots at 390 and 1400 px.
- Wasted time on: aborting the event stream shows the "cannot reach the runner" notice; hide it before screenshots.
- Faster next time: same.
- Perfect? yes
- Follow-up: none
