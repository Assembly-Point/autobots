---
status: done
---
# Overnight loop, iteration 46: buttons out of the Providers row headers

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:40
- **Finished at:** 2026-12-18 11:55

## Asked
Last axe finding (backlog, medium): `nested-interactive` on Providers. Test now (providers) and Install now (engines) sat inside the row's `<summary>`, a button inside a button for screen readers and keyboard users.

## Plan
- [x] Provider rows: Test now moves out of the summary and sits over the header's right edge (same look)
- [x] Engine rows: Install now the same way; `engineHead` keeps its button for Setup, where it is not in a summary
- [x] Header keeps room for the button on desktop and phone
- [x] axe on every page, light and dark: 0 violations (was 5 nested-interactive nodes)
- [x] Screenshots desktop and phone

## Files touched
`ui/views/providers.js`, `ui/app.css`, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Screen readers and keyboards reach Test now and Install now on Providers as separate buttons.

## Retro
- Duration: 15 min. Verified how: axe-core over all pages both themes, screenshots 1400 and 390 px.
- Perfect? yes.
