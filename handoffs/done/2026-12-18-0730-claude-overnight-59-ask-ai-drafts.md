---
status: done
---
# Overnight loop, iteration 59: Ask AI and command box keep what you type

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 07:10
- **Finished at:** 2026-12-18 07:35

## Asked
A Haiku audit of Ask AI and the Home command box found typed text that is lost or sent to the wrong place, and misleading labels.

## Plan
- [x] Ask AI: a half-typed message stays with its chat (switching chats no longer carries it to another chat, where Enter sent it)
- [x] "Edit and resend" only copied the text: now "Edit in a new chat" forks before that message and prefills it; the original chat is unchanged
- [x] An open diff stays a diff after an answer (it became the plain file)
- [x] A deleted open file closes once with a note, instead of an error toast after every answer
- [x] The error card no longer says "no files were changed" for errors that merely contain "generate", "separate" or "iterate"
- [x] Huge files: the viewer reads only the first 512 KB from disk, and says "first 512 KB only" instead of a line count that looked like the real length
- [x] Command box: Enter while the questions are open says what to do and focuses the first answer; an edit made meanwhile is what gets queued
- [-] Not done: per-chat busy state when two chats answer at once (medium risk, backlog); chat search in Ask AI (backlog)

## Files touched
`ui/views/ide.js`, `ui/shell/command.js`, `src/files.ts`, fr/es catalogs.

## Retro
- Duration: 25 min. Verified how: files tests, lint, typecheck; Playwright: draft A/B/A/B round trip, command box with mocked intake questions (toast, focus, edited text sent, box cleared).
- Handoff times before this one ran about 1h15 ahead of the real local time; this one uses the real time.
- Perfect? yes.
