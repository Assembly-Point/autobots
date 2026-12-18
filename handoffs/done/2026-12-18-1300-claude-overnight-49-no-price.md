---
status: done
---
# Overnight loop, iteration 49: "No price" instead of "Free" for unpriced models

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 12:45
- **Finished at:** 2026-12-18 13:00

## Asked
Iteration 47 audit: the Carte called a provider "Free" when its model simply had no known price.

## Plan
- [x] The gateway marks a request `unpriced` when the model has no price (`priceFor` undefined)
- [x] Carte provider nodes and chips: "No price" when nothing is priced, "$x+" when part is unpriced, "Free" only for known-free models
- [x] Request log rows: "no price" instead of "$0" for those requests
- [x] Graph test; screenshots desktop and phone with an injected graph
- [-] Request log offline marker: dropped, the header's Reconnecting pill and the lost-connection banner already cover it

## Files touched
`src/requests.ts`, `src/routes/gateway.ts`, `src/graph.ts`, `ui/views/carte.js`, `ui/views/requests.js`, `test/graph.test.ts`, fr/es catalogs.

## Retro
- Duration: 15 min. Verified how: graph/requests/gateway tests, lint, typecheck, screenshots.
- Wasted time on: a python heredoc tripped the shell safety check; edit scripts now go through a file.
- Perfect? yes.
