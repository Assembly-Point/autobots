---
status: done
---

# AI gateway: autobots as the one AI endpoint for other tools

## Task
Give autobots every capability of a standalone local AI proxy it was compared with, and do each at least as well:
drop-in proxy routes, a fallback endpoint, a local model queue, image generation and editing, privacy controls,
per-app cost tracking and budgets, time savings, a live traffic view, a summary API.

## Status
- Done: `src/gateway/` config, pricing, inspect, store, activity, limits, queue.
- In progress: upstreams, wire translation, plan, ComfyUI, estimator, the request pipeline.
- Remaining: dashboard API and server wiring, Gateway tab, tests, docs, browser check.

## Key decisions
- Work happens on branch `ai-gateway` in the worktree `.claude/worktrees/ai-gateway`, based on origin/main. The main
  checkout has another task's uncommitted changes (`test/teardown.ts`) and was not touched.
- Written from scratch in TypeScript with no runtime dependencies, with neutral names (nothing organisation-specific).
- The gateway is served on the dashboard's own port; keys come from the provider registry.
- History is SQLite (`data/gateway.db`), metadata only.
- Nothing is committed or pushed without being asked.

## Files touched
- src/gateway/ (new)
- handoffs/2026-12-01-ai-gateway.md

## Next steps
- See Status.

## Open questions / blockers
- Baseline `npm run check` on Windows fails only on the known EPERM temp cleanup in the per-project switches suite.
