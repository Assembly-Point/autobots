---
status: done
---
# Overnight loop, iteration 69: stalled dashboards no longer grow server memory

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:10
- **Finished at:** 2026-12-18 08:22

## Asked
Backlog (iteration 3 audit): SSE clients have no backpressure. A frozen tab or a sleeping laptop keeps receiving the full state (about 140 KB) every 5 s into an unbounded socket buffer.

## Plan
- [x] `src/sse.ts`: `sendState` skips a state frame or keepalive once a client has more than 4 MB unsent; every state frame is the whole state, so the client catches up with the next one
- [x] `src/server.ts` uses it for state frames and keepalives (chat events stay as they are: small and rare)
- [x] Same iteration: the machine summary is read once per frame instead of twice; Setup shows no Remove on the only project folder (was a disabled button whose reason was hover-only)
- [x] `test/sse.test.ts`; server tests, typecheck, lint

## Decisions
- Skip rather than disconnect: a client that drains recovers on its own, and the stall check in the browser still reconnects a truly dead stream.

## Files touched
`src/sse.ts`, `src/server.ts`, `test/sse.test.ts`, `ui/views/setup.js`, fr/es catalogs.

## Retro
- Duration: 15 min. Verified how: unit test with a fake client, server tests (65 pass), full suite 1005 pass earlier in the iteration, lint, typecheck.
- Not measured: a real stalled socket (the buffer growth is from reading the code).
- Perfect? yes.
