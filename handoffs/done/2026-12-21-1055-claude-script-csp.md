---
status: done
---
# Script CSP on every dashboard response

- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-21 10:45
- **Finished at:** 2026-12-21 11:05

## Asked
Close the open "CORS, CSP, cookies and security headers" security check: the local server had no script CSP.

## Plan
- [x] move the inline scripts of brand, changelog and status into files
- [x] default-src 'none' CSP with script-src 'self'; its own CSP for /docs with a pinned, hashed Scalar file
- [x] test, browser probe, changelog, on `main`

## Decisions
- Inline styles stay allowed: the UI sets widths and colours at runtime.
- The hosted Worker is not deployed here; its CSP was already strict (the moved scripts now also work there).

## Files touched
- `src/http.ts`, `src/openapi.ts`, `src/routes/gateway.ts`, `ui/{brand,changelog,status}/`, `test/security.test.ts`

## Changelog line
The dashboard now tells the browser to run only its own script files and to contact only your own server.

## Retro
- **Duration:** 20
- **Verified how:** tests, plus a browser on an isolated demo server: every page renders, injected inline script, onerror and outside fetch refused.
- **Wasted time on:** nothing
- **Faster next time:** nothing
- **Perfect?** yes; the running gateway needs a restart to send the new headers.
- **Follow-up:** restart autobots when convenient.
