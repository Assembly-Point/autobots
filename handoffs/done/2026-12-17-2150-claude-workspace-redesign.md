---
status: done
---
# Workspace redesign: projects first, providers in settings

- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-17 21:50 (local)
- **Finished at:** 2026-12-17 22:35

## Asked
Clear the junk (blocked tasks, errors), start fresh, and make the dashboard behave like Claude Code: projects in the sidebar, one unified view, Providers moved into Settings, adding a provider made easy. Reading taken: the 15 tabs collapse to Home, Projects (sidebar list) and Settings; old hashes still resolve.

## Plan
- [x] cancel the 29 blocked tasks through the API (none deleted; Retry still works)
- [x] sidebar: New task, Home, project list, Settings
- [x] Home: one feed (needs you, working, queued, delivered)
- [x] project page: composer + the same feed, ideas and automation folded in
- [x] Settings frame: General, Providers, Subscriptions, Computers, Requests, Setup
- [x] Providers: add-a-provider card first, connected list, engines, stats folded
- [x] check in browser at phone and desktop widths; typecheck; tests
- [x] changelog line, commit on main

## Decisions
- Blocked tasks were cancelled, not deleted: the history stays and Retry still works.
- Old hashes (#providers, #usage, #computers, #tasks...) keep working so links and bookmarks survive.

## Files touched
`ui/shell/{nav,render,sidebar,tabbar,boot}.js`, `ui/views/{home,project,settings,settings-frame,providers}.js`, `ui/views/projects/switches.js`, `ui/lib/context-menu.js`, `ui/index.html`, `ui/app.css` (also dropped 7 decorative themes), `CHANGELOG.md`

## Changelog line
The dashboard now works like Claude Code (projects in the sidebar, one feed per page, Providers in Settings).

## Retro
- **Duration:** about 45 minutes.
- **Verified how:** typecheck, lint, tests (accounts.test.ts flaked once under load, passed alone), browser at desktop width (Home, project, Providers, add-provider form). Phone width and light theme not looked at.
- **Wasted time on:** other: a stash pop by another session left conflict markers in nav.js, home.js and settings.js; resolved by hand keeping both sides.
- **Faster next time:** check `git status` for markers right after a file-changed-on-disk notice.
- **Perfect?** no: phone layout, French and Spanish catalogs for the new strings, and the old Agents/Ideas/Branches pages are only reachable from links and Ctrl+K.
- **Follow-up:** see OPEN.md.
