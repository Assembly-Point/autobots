---
status: done
---
# Overnight loop, iteration 66: the open page stops rebuilding itself while nothing changes

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 09:40
- **Finished at:** 2026-12-18 10:00

## Asked
Haiku performance audit: the 5 s heartbeat pushes the whole state, and the rebuild gate (`sigOf`) covered fields that change constantly.

## Plan
- [x] Measured first: 16 s idle on Tasks and Projects, `#view` was rebuilt 3 times (every heartbeat). Cause: `subscriptions.now` (the server clock) in every frame, then machine load (every 15 s), project scans and log lines (`opsDone`, `activity`), and providers' rolling call buckets
- [x] `ui/lib/sig.js`: the signature leaves out the clock, machine load (except Computers), log and ops (except Activity), provider buckets (except Providers); scan time counts only as "scanned or not"
- [x] After: 0 rebuilds in 16 s idle on Tasks, Home, Team, Projects, Carte; Providers and Usage still rebuild when their own data moves
- [x] Test (`test/sig.test.ts`): heartbeat and background fields ignored, task, provider health and per-view fields still count; Playwright: a new task still appears on Tasks within 1.5 s
- [-] Not done: server-side heartbeat sends the full state every 5 s (about 140 KB here); state.json fsync per mutation; unbounded vetoed ideas, attempts and goals (backlog)

## Files touched
`ui/lib/sig.js` (new), `ui/components.js`, `ui/shell/render.js`, `test/sig.test.ts`.

## Retro
- Duration: 20 min. Verified how: before/after MutationObserver counts (qa86), frame diffs through the real sigOf (qa87), sig tests, typecheck, lint.
- Perfect? yes.
