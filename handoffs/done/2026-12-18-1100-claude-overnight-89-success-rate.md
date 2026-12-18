---
status: done
---
# Overnight 89: Activity success rate from attempts

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:00 (local)
- **Finished at:** 2026-12-18 11:05

## Asked
Overnight loop iteration 89: Activity "success rate" counted log lines (ok vs error) and showed "–" next to 14 failed attempts.

## Plan
- [x] Rate = attempts in 24 h that did not fail, from `attempts24h` and `failed24h` (iteration 86)
- [x] Tooltip says what counts as a failure
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- No change, cancelled and interrupted attempts count as not failed, same as `failed24h`.

## Files touched
- `ui/views/activity.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `CHANGELOG.md`

## Changelog line
Activity's success rate is now the share of attempts in the last 24 hours that did not fail, so it agrees with the attempts tile instead of showing "–" after a night of failures.

## Retro
- **Duration:** about 5 minutes.
- **Verified how:** sandbox Activity at 1366 and 390 px: "0%" in red next to "14 attempts, all failed"; screenshot looked at. The server counts are covered by the iteration 86 test.
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes.
