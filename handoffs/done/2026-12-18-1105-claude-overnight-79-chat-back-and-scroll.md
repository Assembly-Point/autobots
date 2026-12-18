---
status: done
---
# Overnight loop, iteration 79: Back between chats, reading place kept per chat

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 10:45
- **Finished at:** 2026-12-18 11:05

## Asked
The rest of the iteration 78 chat page audit: Back left the page, switching chats lost the reading place, Esc did not close the phone chat list, and a search with no match had no way out on screen.

## Plan
- [x] `toUrl`: going from one saved chat to another pushes a history entry; a new chat getting its id, a file or a project change still replace it
- [x] `readAt` (module level, so it survives the rebuild Back causes): scroll position per chat id and message count, saved when leaving a chat unless at the end
- [x] Esc closes the phone chat list and puts focus on its button; the unused scrim (class `nav-on`, styled nowhere) is gone
- [x] "Clear search" button in the no-match line
- [x] Playwright with two sandbox chats given 24 messages: A read at 1500 px, B, back to A at 1500, idle repaint keeps it, Back to B at its place; Back and Forward through three chats then to Home; Esc on phone; Clear search

## Files touched
`ui/views/ide.js`, fr/es catalogs, CHANGELOG.md.

## Retro
- Duration: 20 min. Verified how: Playwright (sandbox chats filled by a scratch script; the server caches chats, so it needed a restart), lint, typecheck.
- Perfect? yes.
