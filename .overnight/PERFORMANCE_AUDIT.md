# Performance and engineering audit

## Iteration 1 (Haiku agent, sandbox with 2 repos and 4 tasks)
Measured:
- `GET /api/state`: ~92 to 97 KB, 3.7 ms average over 20 requests. `providers` is ~63% of it (24-bucket stats per provider).
- `/api/events`: the 5 s heartbeat pushes a full state frame even when nothing changed: ~19 KB/s idle per open tab.
Read from code (not measured): duplicate `readHistory` and `summary()` per frame, no SSE backpressure, sync `appendFileSync` per activity line with no rotation, full-state `JSON.stringify` + `fsyncSync` every 150 ms while busy, header/sidebar repainted on every frame.
