---
status: done
---
# Design system: apply the UX principles
- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-17 21:29 (local)
- **Finished at:** 2026-12-17 21:45

## Asked
Make the dashboard's design system follow a list of UX principles (progressive disclosure, undo over confirm, feel fast,
smart defaults, direct manipulation, adaptive layouts, personalization, state preservation, microinteractions, empty
states, multimodal input, transparency, mobile vs desktop). Add a skeleton module like storage / vvd-photo-metadata.
Reading taken: audit, fix the gaps that are safe to fix now, write the rules down, list the rest.

## Plan
- [x] `ui/lib/skeleton.js` (shapes from storage's loading.tsx) used in task details, Branches, Projects, Settings
- [x] `ui/lib/empty.js` empty states with a next action, on 10 views
- [x] Settings > Display: text size, density, animations (`lib/prefs.js`, applied before first paint)
- [x] Remember filters, last page and scroll per page; reopen where you left
- [x] Optimistic task actions, Undo for cancel of a queued task, removing a prompt, resetting project order
- [x] Branches "Show more history" keeps the graph up while it loads
- [x] Press no longer moves buttons (AGENTS.md 11)
- [x] docs/design-system.md, indexes, ARCHITECTURE, AGENTS pointer; fr/es strings
- [x] changelog line; typecheck, lint, ui-prefs and i18n tests pass

## Decisions
- New CSS in `ui/design.css`, not app.css (already 1,600 lines).
- Text size overrides the `--fs-*` tokens rather than CSS zoom, so drag, canvas and media queries are unaffected. 51
  hardcoded px font sizes in app.css do not scale yet.
- Voice input left out: browser speech recognition sends audio to an outside service, which needs Alex's OK.
- Cancel of many blocked tasks and Retry of many keep their confirm: not exactly undoable / costs tokens.

## Files touched
- `ui/lib/skeleton.js`, `ui/lib/empty.js`, `ui/lib/prefs.js`, `ui/lib/prefs-boot.js`, `ui/design.css`, `ui/index.html`, `ui/app.js`, `ui/lib/splash.js`
- `ui/shell/{boot,nav,render}.js`, `ui/components.js`, `ui/dialogs/task-detail.js`
- `ui/views/{tasks,home,team,activity,ide,requests,stats,branches,settings}.js`, `ui/views/projects/table.js`
- `ui/lib/i18n/{fr,es}.js`, `test/ui-prefs.test.ts`, `docs/design-system.md`, `docs/README.md`, `docs/fr/README.md`, `ARCHITECTURE.md`, `AGENTS.md`

## Changelog line
See CHANGELOG.md, 2026-12-17 (three lines).

## Retro
- **Duration:** about 75 minutes.
- **Verified how:** tests (ui-prefs, i18n), typecheck, lint; screenshots in headless Chrome of Tasks, Projects, Home,
  Settings (desktop and phone width, light and dark, large text + compact + reduced motion), all skeleton shapes;
  scripted reload check of remembered filter, search and last page.
- **Wasted time on:** nothing.
- **Faster next time:** a fixture state with tasks would let the optimistic and Undo paths be clicked in a browser.
- **Perfect?** no: optimistic/Undo task actions not clicked against real tasks; hardcoded px fonts do not scale.
- **Follow-up:** see OPEN.md lines for shortcuts, image input, swipe, resizable panels, px fonts.
