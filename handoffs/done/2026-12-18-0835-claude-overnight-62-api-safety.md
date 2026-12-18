---
status: done
---
# Overnight loop, iteration 62: API safety from an adversarial audit

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:08
- **Finished at:** 2026-12-18 08:35

## Asked
A Haiku adversarial read of `src/routes/` (8 findings). Each one was checked in the code before fixing.

## Plan
- [x] A broken keys.json (typo, lock) was read as empty and then overwritten on the next key or model save, deleting every other provider's key. Now the save stops with "fix or delete the file" and the file is untouched (`src/jsonfile.ts`)
- [x] Same for subscriptions.json (saved mail password, watched accounts): 409 `bad_file`
- [x] keys.json and subscriptions.json saved with a byte order mark (Windows PowerShell 5.1) are read instead of ignored
- [x] The same project twice in a git job ran two jobs on one clone at once: names are deduped
- [x] `/apply` approve and cancel returned ok for a task in the wrong state: same 409s as the dedicated routes
- [x] `.GIT/config` passed the hidden-folder guard (case-insensitive disks): compared lowercased
- [x] An async FileError from the diff route became a 500: `run` awaits
- [x] A negative budget silently deleted the cap: 400; a malformed app name is 400 instead of 500
- [-] Not done: client keys against double-submitted tasks and goals, and a length cap on goals (backlog)

## Files touched
`src/jsonfile.ts` (new), `src/providers/registry.ts`, `src/subscriptions.ts`, `src/routes/accounts.ts`, `src/routes/tasks.ts`, `src/routes/repos.ts`, `src/files.ts`, `src/routes/files.ts`, `src/routes/gateway.ts`, tests in onboarding, server, files.

## Retro
- Duration: 27 min. Verified how: 6 test files (168 pass), typecheck, lint, curl on the sandbox for budgets.
- Perfect? yes.
