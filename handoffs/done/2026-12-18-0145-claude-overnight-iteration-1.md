---
status: done
---
# Overnight loop, iteration 1: visible UI bugs

- **Agent:** claude (Opus 5.5), Haiku auditors
- **Asked at:** 2026-12-18 01:32
- **Finished at:** 2026-12-18 02:00

## Asked
Alex's overnight brief: keep finding, fixing and verifying product improvements. This iteration fixes the visible bugs the audit confirmed.

## Plan
- [x] baseline (tests, lint, typecheck, 16 pages x 2 widths)
- [x] fix sidebar "null", header pill dot, phone Settings tabs, Subscriptions "not soon"
- [x] changelog line
- [x] lint and typecheck pass; screenshots looked at

## Decisions
- Header pill dot hidden on phone only: with it, "Ask AI" wrapped to two lines at 390 px.
- `.overnight/` holds the loop's state, backlog and run reports, as the brief asked.

## Files touched
- `ui/shell/sidebar.js`, `ui/app.css`, `ui/views/usage.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `.overnight/*`

## Changelog line
Fixed a stray "null" under the sidebar projects, the header status dot, cut-off Settings tabs on a phone, and a green "not soon" on Subscriptions before any data.

## Retro
- **Duration:** ~30 min.
- **Verified how:** DOM scan of 16 pages at 1400 and 390 px, screenshots of each change.
- **Wasted time on:** nothing.
- **Faster next time:** keep the sandbox and scan scripts.
- **Perfect?** yes for these four; new fr/es string written by me ("needs a reading").
- **Follow-up:** none.
