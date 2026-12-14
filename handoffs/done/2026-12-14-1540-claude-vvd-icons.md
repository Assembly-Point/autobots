---
status: done
---
# Use vvd-icons in the dashboard
- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-14 15:40 (local)
- **Finished at:** 2026-12-14 16:05
## Asked
Make autobots use vvd-icons; add any missing icon there.
## Plan
- [x] add missing icons to vvd-icons (commit 920c67b)
- [x] generate ui/lib/icons.js, replace hand-drawn and emoji icons
- [x] changelog, checks, one render, on `main`
## Decisions
- Generated and committed file, not a dependency: autobots has no build step and vvd-icons is a sibling repo.
- Splash animation, favicon, app icons and the Google sign-in logo stay as artwork.
## Files touched
- `scripts/sync-icons.mjs`, `ui/lib/icons.js`, `ui/**` call sites, `docs/development.md`
## Changelog line
Icons now come from the shared VVD set.
## Retro
- **Duration:** 25 min.
- **Verified how:** npm run check; providers page in the browser pane; no empty icon on 11 views with an empty project list.
- **Wasted time on:** stale page: navigating to the same hash did not reload modules.
- **Faster next time:** reload after editing.
- **Perfect?** no: views needing projects or tasks, light theme and phone width were not looked at.
- **Follow-up:** none.
