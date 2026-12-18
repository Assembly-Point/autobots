---
status: done
---
# Workspace redesign: phone, light theme and French/Spanish

- **Agent:** claude (Sonnet 5.5)
- **Asked:** "finish everything" (the follow-ups left by the workspace redesign)

## Plan
- [x] Check the redesign at 375px: Home, Projects, a project, Providers
- [x] Check the light theme: Home, Providers
- [x] Add the fr and es catalog lines for the new strings
- [x] typecheck, lint, catalog tests

## Decisions
- Provider rows wrapped badly on a phone (the model and spending lines were cropped). Under 600px the row now wraps and the spending text wraps instead of being cut.
- The scouts-ideas link used a plural trick that cannot be translated; it is now two whole strings.

## Files touched
`ui/app.css`, `ui/views/project.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `handoffs/OPEN.md`, `CHANGELOG.md`

## Changelog line
Provider rows no longer crop on a phone; the new workspace labels are in French and Spanish.

## Retro
- Duration: about 20 minutes. Verified how: browser pane at 375px and desktop light, French switch on Providers; `npm run typecheck`, `npm run lint`, i18n tests.
- Wasted time on: nothing notable.
- Faster next time: a script that lists new English strings missing from the catalogs (tmp/strs.mjs did this by hand).
- Perfect? yes, except the Spanish and French wording has not been read by a native speaker.
- Follow-up: none.
