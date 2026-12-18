---
status: done
---
# Overnight loop, iteration 64: someone who only wants a local model

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:55
- **Finished at:** 2026-12-18 09:20

## Asked
Haiku story round: Priya, macOS, only Ollama or LM Studio, no key. Setup said everything was ready while no model server ran; Ask AI offered a stopped server as ready; Providers never said what local servers need.

## Plan
- [x] Setup: a local server counts only once it answered; the built-in agents (api, bionic) are not "Ready" when no provider answers; engine names readable ("Built-in agent", not "api")
- [x] Setup: when a local server did not answer, say so and say to start it; with no key at all, mention Ollama or LM Studio
- [x] Ask AI: a local server whose last check failed is "not running on this computer", not ready, so Auto skips it; "connection refused" errors get the Open Providers fix
- [x] Providers: under Connected, "Ollama and LM Studio need no key: start one, then Test now" while nothing works; an unchecked local server no longer says "Has a key"
- [x] `local` exposed on the provider view
- [x] Test: onboarding with only local servers on, down then up; Playwright: Providers desktop and phone
- [-] Not done: "Queued" toast when the model could not prepare a task because the local server is down; LM Studio auto-load with no model picked (backlog)

## Files touched
`src/onboarding.ts`, `src/providers/registry.ts`, `src/routes/chat.ts`, `ui/views/ide.js`, `ui/views/providers.js`, `ui/views/providers-overview.js`, `test/onboarding.test.ts`, fr/es catalogs.

## Retro
- Duration: 25 min. Verified how: onboarding, chats, providers tests (85 pass), typecheck, lint, Playwright screenshots.
- Perfect? yes.
