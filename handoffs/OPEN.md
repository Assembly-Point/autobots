# Open follow-ups

One line each: `YYYY-MM-DD <agent>: what is left, and the exact command or decision that finishes it.`
Delete a line when it is done. Ideas outside a task's scope go here too, with their evidence.

2026-12-09 claude: item 7 (build version, build time, SHA in Settings > About): none exists; `src/cli.ts:36` reads the version only. Decide where the build time comes from (git commit time at start, or a generated file), then add the About section in `ui/views/settings.js`.
2026-12-09 claude: item 8 and 9 (new-version banner polling `/api/health`, What's new): not started. Needs item 7 first.
2026-12-09 claude: item 17 (server log): no rotating `logs/app.log`, no ring buffer, no `GET /api/logs`. New module `src/log.ts`, wired into `src/server.ts`.
2026-12-09 claude: item 18 (browser console): no fetch or XHR wrapper, no `window.onerror` capture in `ui/`. Add `ui/lib/net-log.js`, imported first by `ui/app.js`.
2026-12-09 claude: item 19 (crash report): no pid file or previous-run detection. Write `data/app.pid` at start, remove on exit, log a note when a stale one is found.
2026-12-09 claude: item 23 (URL state): only `ui/panels/drawer.js` and `ui/views/branches.js` call `pushState`. Extend to tab, filter, sort and menu in `ui/app.js` and `ui/state.js`, then reload-test each view.
2026-12-09 claude: item 25 (favicon): `favicon.svg` and the apple-touch PNG exist, `/favicon.ico` does not. Add an `.ico` built from `ui/favicon.svg`.
2026-12-09 claude: item 29 (smoke tests): none. Add a Playwright script `npm run smoke` covering each page, console errors and 404s.
2026-12-09 claude: items 30, 31, 32 (`/brand`, `/changelog`, `/tests`): none exist. `/changelog` can render `CHANGELOG.md`; `/tests` can read a JSON report written by `npm test`.
2026-12-09 claude: item 34 (CI data stamped into the build): `.github/workflows/ci.yml` runs check only. Add the run number and SHA to the build info once item 7 exists.
2026-12-09 claude: item 36 (OpenAPI and `/docs`): none. Generate the spec from the route table and serve it with Scalar.
2026-12-09 claude: item 12 (launch): `run.bat` and `setup.bat` exist, but the `-ExecutionPolicy Bypass` call and the pause-on-error guard were not checked. Read both and confirm.
2026-12-09 claude: table rules (design skill section 12): `ui/views/projects/table.js` not checked for icons, sort, search and editable columns. Check with `grep -n "sort\|search\|hide" ui/views/projects/table.js`.

2026-12-11 claude: disk load is not read by the local gate (memory is the proxy). Add a Windows disk-queue reading (typeperf) to src/machine.ts and feed it to loadOf in src/providers/localgate.ts.
2026-12-14 claude: free images: the saved Pollinations key gets HTTP 401 on image generation (replace it from https://enter.pollinations.ai/keys); AI Horde never called live; OpenRouter, NVIDIA and SiliconFlow image free tiers not verified; `gateway` config (imageChain, freeImages) is not loaded by `Config`.
2026-12-15 claude: launch still retries blocked CI and task-file tasks at once (66 on this PC) and indexes every repo. Decide whether blocked tasks should wait for a Retry after a restart: `tickIn` in src/runner.ts.
- 2026-12-16 claude: flaky on macOS CI: test/codeindex.test.ts "the MCP server speaks the protocol over stdio" returned "the index is empty" once, passed on rerun; look at it if it recurs.
2026-12-17 claude: design system gaps (docs/design-system.md "Not done yet"): customizable shortcuts (`ui/shell/boot.js` keydown table), image drop/paste into New task (needs a server route for attachments), swipe actions on task rows, drag-resizable Ask panel.
2026-12-17 claude: voice input in the command box: Chrome's speech recognition sends audio to Google. Decision for Alex: allow it (opt-in in Settings > Display) or skip it.
2026-12-18 claude: `ui/app.css` still has 3 fixed sizes above the scale (34px, 30px, 32px, in the sub-view ring and stat numbers), and `ui/views/*.js` has inline `style: 'font-size:16px'` and `12px` (usage.js, accounts.js, connection.js, new-task.js). Add a `--fs-3xl` token and move them to the tokens.
2026-12-18 claude: `ui/design.css` (text-size overrides) and `ui/app.css` (:root tokens) both define `--fs-*`; one source of truth is needed. Check the load order before moving them.
2026-12-18 claude: the new fr/es workspace strings (Add a provider, Automation, Manage...) were written by me, not a native speaker: have one read `ui/lib/i18n/fr.js` and `es.js` from the end of the file.
2026-12-18 claude: command center: the runner now writes its beat (src/runner.ts beatCommandCenter) but does not take jobs from the queue. Decide with Alex whether queued jobs should run through the engines, and how: that changes live behaviour.
2026-12-18 claude: Providers puts working providers first only once one works (ui/views/providers.js providersView); not seen in a browser because the sandbox had none. Open Settings > Providers on an install with a working key and check the order.
2026-12-18 claude: the dashboard does not show the watchdog's findings (stalled agents, stuck loop, CI, deploys) as their own card; they only reach the activity feed. Add `findings` to the /api/state view (src/server.ts makeView, `diagnose(watchInput(r, t0))`) and a Health section in `ui/views/home.js`, with fr/es strings for the finding texts.
- 2026-12-18 claude: check Tasks > Approve all with a project picked approves only that project (sandbox had no inbox tasks). Seed two inbox tasks in two projects, pick one, press Approve all.
- 2026-12-18 claude: Ask AI, check that Changes and the file tree update after an agent turn on a real computer (iteration 19, verified by code review only).
