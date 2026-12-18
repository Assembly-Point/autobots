---
status: done
---
# Overnight 88: phone Projects table behind a heading

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 10:50 (local)
- **Finished at:** 2026-12-18 11:00

## Asked
Overnight loop iteration 88. The morning audit found phone Projects showing the 19-column Git table under the cards, with only three columns in view.

## Plan
- [x] Phone (max-width 760px): the table sits in a closed `details` ("Git status and bulk actions"), remembered in `openKeys`
- [x] A link with a filter or sort (`#projects?sort=name`) opens it
- [x] The 30 s status refresh skips while it is closed
- [x] Desktop unchanged
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Same box and summary pattern as "Reliability and usage" on Providers.

## Files touched
- `ui/views/projects/table.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
On a phone, Projects no longer ends with a 19-column table that does not fit: Git status and bulk actions open from a heading under the project cards.

## Retro
- **Duration:** about 10 minutes.
- **Verified how:** Playwright touch phone: closed by default, tap opens with 3 rows, `?sort=name` link opens it; desktop has no details and 3 rows; screenshots looked at.
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes. The "Custom order / Reset to A to Z" label is not shown on phones (it was in the old heading).
