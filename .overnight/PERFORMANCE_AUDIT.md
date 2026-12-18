# Performance and engineering audit

## Iteration 1 (Haiku agent, sandbox with 2 repos and 4 tasks)
Measured:
- `GET /api/state`: ~92 to 97 KB, 3.7 ms average over 20 requests. `providers` is ~63% of it (24-bucket stats per provider).
- `/api/events`: the 5 s heartbeat pushes a full state frame even when nothing changed: ~19 KB/s idle per open tab.
Read from code (not measured): duplicate `readHistory` and `summary()` per frame, no SSE backpressure, sync `appendFileSync` per activity line with no rotation, full-state `JSON.stringify` + `fsyncSync` every 150 ms while busy, header/sidebar repainted on every frame.

## Iteration 25 (orchestrator, Chrome DevTools metrics, sandbox with 116 tasks, runner paused)
Measured over 15 s per page, 1400 px, after a 4 s settle (`/home/user/tools/perf1.mjs`):

| Page | State frames | Script | Layout | Style recalc | DOM nodes |
|---|---|---|---|---|---|
| Home | 4 | 19 ms | 10 ms | 121 ms | 2,933 |
| Tasks (All, 100 shown) | 4 | 76 ms | 52 ms | 140 ms | 15,767 |
| Projects | 4 | 19 ms | 9 ms | 104 ms | 2,184 |
| Providers | 4 | 62 ms | 38 ms | 139 ms | 6,654 |

Reading: under 10 ms of script per state frame even on the heaviest list, so the "header repaints on every frame" item costs too little to be worth a change. Style recalculation (100 to 140 ms per 15 s, on every page) is the largest line and is the same with almost no DOM, so it comes from page-wide ticking (relative times, the spinner) rather than the views. JS heap 3 to 5 MB. No action taken; the backlog item is closed as not worth the risk.
