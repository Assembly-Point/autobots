# Iteration 1 (2026-12-18, 01:32 to ~02:00 Québec time)

1. **Inspected:** repo layout, AGENTS.md, handoffs, 16 pages at 1400 and 390 px in a sandbox (`AUTOBOTS_HOME` with `concurrency: 0`, port 4791, two throwaway repos, 4 seeded tasks).
2. **Discovered:** 4 Haiku agents (UX, journeys, engineering, product) returned ~36 findings; the orchestrator confirmed the visual ones on screenshots and with a DOM scan. See BACKLOG.md.
3. **Changed:** sidebar null text, header pill dot, phone Settings tabs, Subscriptions projection with no data.
4. **Why:** visible on every page (null), broke "text wraps, never crops" (tabs), and broke "never show an estimate as confirmed" (not soon).
5. **Files:** `ui/shell/sidebar.js`, `ui/app.css`, `ui/views/usage.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`.
6. **Tests:** lint, typecheck. No unit test covers these views.
7. **Verification:** DOM scan 32 → 0 stray-null page views; screenshots of each change.
8. **vs baseline:** stray text 32 → 0; cropped text 2 → 1 (remaining one is an intended ellipsis).
9. **Regressions:** wider pill pushed "Ask AI" to two lines on phone; fixed by hiding the dot on phone only.
10. **Remaining:** see BACKLOG.md "Open, high".
11. **Next:** Agents card wording, Project empty state, blank submits, `POST /api/tasks` error codes, SSE heartbeat payload.

Sandbox start:
```
mkdir -p /home/user/sbx/home && cp <config> /home/user/sbx/home/config.json
AUTOBOTS_HOME=/home/user/sbx/home node src/cli.ts up   # config: port 4791, concurrency 0, autoqueue/ci/discovery/codeIndex false, scout.maxPerDay 0, onboarding.done true
```
