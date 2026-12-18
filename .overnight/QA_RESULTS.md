# QA results

## Iteration 1
- DOM scan (`scan.mjs`, 16 pages x 2 widths): before, "null" text on 32 of 32 page views; after, 0. Cropped text: Settings tabs on phone fixed; "LM Studio (this computer)" ellipsis at 1400 px remains (intended ellipsis on a provider row).
- Screenshots looked at: header pill (dot visible on desktop, hidden on phone so Ask AI keeps one line), Settings on phone (tabs wrap on 3 lines, nothing cropped), Subscriptions on phone with no data ("–, needs a reading").
- `npm run lint` 0 errors; `npm run typecheck` 0 errors. No test covers these views; nothing to re-run.

## Iteration 2
- Playwright QA (`qa2.mjs`): empty Send shows "Describe the change first." and focuses the box; New task with spaces stays open with that validation message; a typed prompt survives Esc and a reload; queueing creates exactly 1 task and clears the kept text. All 5 checks pass.
- API: unknown engine → 400 `unknown_engine` (no task created), unknown repo → 400 `unknown_repo`, empty prompt → 400 `empty_prompt`. `test/server.test.ts` 55/55 (1 new test).
- Screenshots: Home (queued row now one short line), Agents card (new wording), empty project page.
- DOM scan: 0 stray text on 16 pages x 2 widths.
