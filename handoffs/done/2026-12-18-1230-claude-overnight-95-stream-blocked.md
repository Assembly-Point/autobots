---
status: done
---
# Overnight 95: connection screen when only live updates fail

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 12:30 (local)
- **Finished at:** 2026-12-18 12:50

## Asked
Overnight loop iteration 95. QA (iteration 94) found that with `/api/events` failing but `/api/state` working, the page flapped between "Reconnected" and "Lost connection" every ~10 s.

## Plan
- [x] `retryConnection`: a working state fetch refreshes the page but no longer marks it live; only a state from the stream does (the hosted copy, which has no stream, still goes live on a fetch)
- [x] `reopenStream`: open a fresh stream whenever the current one is not open (it could sit in CONNECTING forever)
- [x] Lost screen and connection help: when the last try reached autobots, say "Live updates are not getting through" and name the likely causes
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Kept the full-screen notice: the page is not live, so nothing should look current, but each try still refreshes the numbers.

## Files touched
- `ui/dialogs/connection.js`, `ui/dialogs/lost.js`, `ui/shell/boot.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
When autobots answers but live updates are blocked (a proxy, antivirus or extension), the connection screen now says so and stays put, instead of flashing "Reconnected" and "Lost connection" every few seconds.

## Retro
- **Duration:** about 20 minutes.
- **Verified how:** the QA scripts in `/home/user/tools/audit94`: with the stream answering 500 for 30 s, no "Reconnected" toast and the heading reads "Live updates are not getting through"; unblocking it closes the screen within 14 s; 20 s offline then online still recovers without a reload.
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes.
