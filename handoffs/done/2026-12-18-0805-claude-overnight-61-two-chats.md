---
status: done
---
# Overnight loop, iteration 61: two Ask AI chats answering at once

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 07:52
- **Finished at:** 2026-12-18 08:05

## Asked
Iteration 59 audit: busy, streaming and stopping were one flag for the whole page. Send in chat A, switch to B and send there: when A finished, B showed Send while it still answered and Stop did nothing; going back to A during its answer showed no progress.

## Plan
- [x] Streaming and Stop state kept per chat (`streaming` Map, `stoppingIds` Set)
- [x] Coming back to a chat whose answer this tab is reading puts its live answer and status line back
- [x] An answer that ends in another chat leaves the shown chat's buttons and text box alone
- [x] Playwright with mocked, held answers: A and B sending, back to A (live status shown), A ends while on B (Stop stays, Stop calls B), B ends (Send back)

## Files touched
`ui/views/ide.js`.

## Retro
- Duration: 13 min. Verified how: lint, typecheck, Playwright (qa84).
- Perfect? yes.
