# QA results

## Iteration 1
- DOM scan (`scan.mjs`, 16 pages x 2 widths): before, "null" text on 32 of 32 page views; after, 0. Cropped text: Settings tabs on phone fixed; "LM Studio (this computer)" ellipsis at 1400 px remains (intended ellipsis on a provider row).
- Screenshots looked at: header pill (dot visible on desktop, hidden on phone so Ask AI keeps one line), Settings on phone (tabs wrap on 3 lines, nothing cropped), Subscriptions on phone with no data ("–, needs a reading").
- `npm run lint` 0 errors; `npm run typecheck` 0 errors. No test covers these views; nothing to re-run.
