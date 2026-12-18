---
status: done
---
# Overnight 110: Open pull request without a draft, Québec typography in French

## Asked
Overnight loop (Alex). Follow-up from the iteration 109 audit: Open pull request appeared only after drafting the PR text.

## Plan
- [x] Offer Open pull request next to Draft PR text (task title, no description)
- [x] Translate "{0} file{1} against {2}" in the Changes fold
- [x] Québec typography in every French value: ’, nbsp before ":", none before ; ? !, nbsp inside « »
- [x] Update the one test that pinned the old spacing
- [x] Look at it: drawer in French, Home and Tasks on a phone in French

## Decisions
- Without a draft the PR gets no description: the request can be private (tests call it "secret request"), so it reaches GitHub only through text someone has read.
- Typography fixed by a values-only pass over the catalog; keys stay as they are so lookups do not change.

## Files touched
ui/views/task-diff.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, test/i18n.test.ts, CHANGELOG.md, .overnight/*

## Changelog line
Task panel: Open pull request without drafting first; French typography fixed across the app.

## Retro
- Duration: about 25 min.
- Verified how: typecheck, lint, npm test 1024 pass / 0 fail; Playwright: the button posts {title, body: ""}; French screens have no space before : ; ? ! left.
- Wasted time on: nothing notable.
- Faster next time: run the typography pass whenever many French keys are added.
- Perfect? yes
- Follow-up: none.
