---
status: done
---

# Seasonal tab and home-screen icons
- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-11 (resumed 2026-12-14 13:50)
- **Finished at:** 2026-12-14 14:15

## Asked
Dress the dashboard's tab icon and iOS home-screen icon with a hat and accents for New Year, Valentine's Day, St. Patrick's Day, Easter, Halloween and Christmas, chosen by the local date, using the kit already proven in the Weather app. Outside a holiday nothing changes.

## Plan
- [x] read AGENTS.md, previous icon handoff, how `ui/` is served (local server and hosted Worker)
- [x] copy `seasons.js` and `seasonal-icons.js` into `ui/lib/`, start them from `ui/lib/seasonal-boot.js` (imported first by `app.js` and the status, changelog and brand pages)
- [x] generate the 12 PNGs into `ui/seasonal/` and look at the contact sheet
- [x] let the hosted Worker serve the seasonal PNGs without a session (iOS fetches the touch icon without cookies)
- [x] tests (calendar, PNG set, Worker allowlist), typecheck, lint
- [x] browser check: `?season=halloween` swaps both links and both PNGs load (32 and 180); today (Christmas) applies; `?season=none` and `applySeasonalIcons(null)` restore the original links
- [x] changelog line (en and fr)
- [x] checks pass; committed; on `main`

## Decisions
- PNGs live in `ui/seasonal/`, next to the other icons, so the local server and the Worker assets both serve them. `sw.js` caches nothing, so there is no precache to avoid.
- The folder URL comes from `import.meta.url`, so it is right at `/` locally, under `/autobots/` on the Worker, and after `pushState`.
- The app already had a PNG `apple-touch-icon`, so none was added.
- Tab icon source is `ui/favicon.svg` (blue robot, transparent); home-screen source is `ui/icon.svg` (white robot on `#0d1117`), top-right hat.
- The DOM swap was checked in a real browser instead of a jsdom test (not a dependency here; adding it would change the lockfile).
- The Worker's sign-in page stays plain: it has no script and its CSP blocks inline script.

## Files touched
- `ui/lib/seasons.js`, `ui/lib/seasonal-icons.js` (kit copies, unchanged), `ui/lib/seasonal-boot.js`
- `ui/app.js`, `ui/status/index.html`, `ui/changelog/index.html`, `ui/brand/index.html` (one import each)
- `ui/seasonal/*.png` (12 files)
- `scripts/make-seasonal-icons.mjs`, `scripts/seasonal-art.mjs` (generator, kept for regeneration)
- `worker/src/handler.ts` (`SEASONAL_ICON` is public like the other icons)
- `test/seasonal-icons.test.ts`, `test/worker.test.ts`

## Changelog line
The tab icon and the iPhone home-screen icon wear a hat and small accents around New Year, Valentine's Day, St. Patrick's Day, Easter, Halloween and Christmas (with a `fr:` line).

## Retro
- **Duration:** about 25 minutes of work, split over a usage limit.
- **Verified how:** node tests (seasonal-icons, worker), `npm run typecheck`, `npm run lint`, one contact sheet, a real browser on a throwaway static server of `ui/`.
- **Wasted time on:** other (a usage-limit pause; a bug in my throwaway static server).
- **Faster next time:** nothing.
- **Perfect?** no: the hosted Worker is not redeployed, iOS not tried on a device, the Worker sign-in page has no holiday icon.
- **Follow-up:** redeploy the Worker (`scripts/deploy-worker.ps1`) so the hosted copy serves `/seasonal/`; on iOS remove and re-add the home-screen shortcut (iOS caches the icon). To regenerate the PNGs: `npm i --no-save sharp`, then `node scripts/make-seasonal-icons.mjs --touch ui/icon.svg --favicon ui/favicon.svg --out ui/seasonal --bg "#0d1117"`.
