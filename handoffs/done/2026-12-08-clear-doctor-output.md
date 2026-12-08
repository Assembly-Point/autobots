---
status: done
completed: 2026-12-08T23:47:58Z
---

# Clear doctor output

## Task
Make npm run doctor print a structured, scannable health check with a fix hint per failure

## Checklist
- [x] Port, config and disk checks, and the report format, with tests
- [x] Wire into the doctor command, with install and sign-in hints from firstrun.ts
- [x] Update docs; run typecheck, lint and tests

## Key decisions
- The port hint names config.json and --port: autobots does not read PORT from .env.
- A port held by autobots itself passes. Providers without a key share one neutral line.
- A broken config.json, a taken port and under 1 GB free are required failures (exit code 1).

## Files touched
- src/doctor.ts, src/cli.ts, test/doctor.test.ts
- ARCHITECTURE.md and the pages in docs/ that describe doctor

## Next steps
None.

## Open questions / blockers
None. Two gemini tests in test/providers.test.ts fail only when a Gemini key is set in the environment.
