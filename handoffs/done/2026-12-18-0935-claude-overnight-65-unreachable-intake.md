---
status: done
---
# Overnight loop, iteration 65: say when no model answered the Home box

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:27
- **Finished at:** 2026-12-18 09:35

## Asked
Iteration 64 story: with a stopped local server, the Home box said "the model could not prepare it", which reads as a model quality problem.

## Plan
- [x] Intake returns `unprepared: 'unreachable'` when the provider error is network or timeout
- [x] Home box toast: "no model answered (is your local model server running? Keys are in Providers)"
- [x] Test: a network ProviderError gives `unreachable` and still queues the task as written

## Files touched
`src/brain.ts`, `ui/shell/command.js`, `test/reply.test.ts`, fr/es catalogs.

## Retro
- Duration: 8 min. Verified how: reply tests (26 pass), typecheck, lint.
- Perfect? yes.
