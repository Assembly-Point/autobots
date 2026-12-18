---
status: done
---
# Overnight loop, iteration 23: "Since you last looked" opens exactly that

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 03:58
- **Finished at:** 2026-12-18 04:02

## Asked
Backlog: the away card counts led to unscoped lists.

## Plan
- [x] `since` key on the Tasks link
- [x] Away chips pass the last-visit time
- [x] Visible bar with Show all; counts follow the limit
- [x] listurl tests

## Decisions
- `since` is not a remembered filter (not in VIEW_FIELDS), so it never sticks silently; any link with filters clears it.

## Files touched
ui/views/tasks.js, ui/components.js, ui/views/home.js, ui/lib/listurl.js, ui/app.css, test/listurl.test.ts, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, .overnight/*

## Changelog line
Since you last looked opens only what changed.

## Retro
- Duration: 10 min
- Verified how: Playwright with injected state, desktop and phone.
- Wasted time on: the state arrives by the event stream first; the /api/state route alone did nothing.
- Faster next time: abort /api/events when injecting /api/state.
- Perfect? yes
- Follow-up: none
