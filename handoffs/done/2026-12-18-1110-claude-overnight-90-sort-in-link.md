---
status: done
---
# Overnight 90: sort order in shared links, "N more" opens the list

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:10 (local)
- **Finished at:** 2026-12-18 11:30

## Asked
Overnight loop iteration 90, from a Haiku audit of a power user (1500 tasks, 40 projects, shares links).

## Plan
- [x] Tasks and Ideas sort in the address (`sort` key, view fields `sortTasks` and `sortIdeas`)
- [x] The last choice in this browser stays the default, and is copied into the view so a copied link carries it
- [x] Home and project "N more" under Working now / Up next is a link to the matching Tasks list
- [x] tests in `test/listurl.test.ts`
- [x] changelog line
- [x] lint, typecheck, full suite; committed; PR

## Decisions
- Not taken: "a bare #tasks link should reset the remembered filter". Remembered choices are a design-system rule; a link with any filter already wins.
- `sortKey` rewrites the address when it fills the remembered default, since the address was written earlier in the same render.

## Files touched
- `ui/components.js`, `ui/lib/listurl.js`, `ui/views/home.js`, `ui/views/project.js`, `ui/app.css`, `test/listurl.test.ts`, `CHANGELOG.md`

## Changelog line
The sort order of Tasks and Ideas is now part of the link, so a shared list opens in the same order. On Home and on a project, "N more" under Working now and Up next opens the full list.

## Retro
- **Duration:** about 20 minutes.
- **Verified how:** listurl tests (10 pass). Playwright: after picking "Oldest first" the URL is `#tasks?f=done&sort=old`, and a fresh browser on that link shows the same sort and first row; `#tasks?f=open` gets `&sort=old` from the remembered choice; "2 more" on Home opens `#tasks?f=queued`.
- **Wasted time on:** nothing.
- **Faster next time:** nothing to add.
- **Perfect?** yes.
