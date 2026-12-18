---
status: done
---
# Overnight loop, iteration 44: command box questions and picker

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 10:25
- **Finished at:** 2026-12-18 10:45

## Asked
Follow-ups from iteration 43: the project picker and the questions card in the Home command box.

## Plan
- [x] Every live update redrew the questions card: answers being typed were wiped and focus lost. Drawn once per card now
- [x] The picker and the questions take focus when they appear; Esc cancels them back to the text
- [x] Enter again with the picker open re-checks the (edited) text
- [x] A failed project check says so instead of "Could not tell from your text"
- [x] Playwright: answer survives a forced redraw, focus on the first answer and on the first suggestion

## Files touched
`ui/shell/command.js`, fr/es catalogs, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
Answers to the command box's questions are no longer wiped while you type; keyboard focus follows the questions.

## Retro
- Duration: 20 min. Verified how: Playwright with intercepted route and intake, forced render.
- Wasted time on: none; the focus check led to the wipe bug.
- Perfect? yes.
