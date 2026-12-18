---
status: done
---
# Overnight 111: undo a merged task

## Asked
Overnight loop (Alex). From the iteration 109 audit: nothing helps undo work that was merged.

## Plan
- [x] "Undo this change" in the panel's menu for merged tasks
- [x] Prefill New task with a revert request (ui/lib/revert.js) and test it
- [x] Look at it in English and French

## Decisions
- A task, not a copied git command: merges are squash, fast-forward or merge commits, and an agent can check which.
- The dialog opens prefilled instead of queueing at once, so the request is read before anything runs.
- French says "Défaire": "Annuler" already means Cancel in this app.

## Files touched
ui/panels/drawer.js, ui/lib/revert.js, test/revert.test.ts, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

## Changelog line
Task panel: Undo this change for merged tasks.

## Retro
- Duration: about 15 min.
- Verified how: test/revert.test.ts, typecheck, lint, full suite; Playwright: the menu item appears on a merged task and fills New task with the repo and the request.
- Perfect? yes
- Follow-up: none.
