---
status: done
---
# Overnight 94: a double click acts once

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 12:10 (local)
- **Finished at:** 2026-12-18 12:25

## Asked
Overnight loop iteration 94. An adversarial Haiku QA run (writes faked in the browser) found that a double click on a row's Cancel cancelled two different tasks.

## Plan
- [x] Row actions: ignore the second click of a double click (`e.detail > 1`), any row click within 600 ms of one, and a task already in flight
- [x] `act()`: the same request while one is out joins it (Pause sent twice)
- [x] Approve all: guarded while its request is out
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- A per-task guard alone would not help: the second click targets another task that slid under the pointer.

## Files touched
- `ui/components.js`, `ui/lib/dialog.js`, `ui/views/tasks.js`, `CHANGELOG.md`, `handoffs/MEMORY.md`

## Changelog line
Double-clicking Cancel on a task row no longer cancels the next task too (the row moves away after the first click, so the second click landed on its neighbour). Double clicks on Pause and Approve all send one request.

## Retro
- **Duration:** about 15 minutes.
- **Verified how:** the QA agent's script (`/home/user/tools/audit94/t5.mjs`, every write answered in the browser): double click on Cancel (desktop and phone), Pause and Approve all each send 1 request, down from 2.
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes.
