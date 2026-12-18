---
status: done
---
# Overnight 116 and 117: pull request delivery says the truth

## Asked
Overnight loop (Alex). A Haiku audit of per-project delivery found a task marked "PR open" when no pull request was made.

## Plan
- [x] src/attempt.ts: no gh, or gh pr create failing, records delivered "branch" (branch still pushed)
- [x] Test in test/runner-nogh.test.ts; checked it fails on the old code
- [x] Merge switch tooltip ends with the project's effective mode
- [x] Look at the tooltip in English and French

## Decisions
- "branch" rather than blocked: the work is done and pushed; only the PR step is missing, and Open pull request can do it later.
- Per-project PR mode and approval are left for Alex: both need a new stored setting and a precedence rule over config.json.

## Files touched
src/attempt.ts, test/runner-nogh.test.ts, ui/views/projects/switches.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
Delivery: no more "PR open" for a pull request that was never created; Merge tooltip says what the project does now.

## Retro
- Duration: about 25 min.
- Verified how: runner-nogh tests (2 pass; the new one fails on the old code), typecheck, lint, full suite; tooltip read in the sandbox in en and fr.
- Perfect? yes
- Follow-up: per-project PR mode and approval (BACKLOG, Alex's call).
