# One-line changes

Fixes too small for a handoff file. One line each, newest at the bottom: `YYYY-MM-DD HH:MM <agent>: what (files)`.

2026-12-10 claude: add gpt-6.2 to Codex chat model list (src/chats.ts), changelog
2026-12-14 claude: fixed 3 failing tests (loose handoffs moved to handoffs/done/, gemini tests ignore shell keys) | handoffs/, test/, AGENTS.md
- 2026-12-14 claude: gateway chat answers send x-autobots-cost-usd when the price is known (src/routes/gateway.ts, test).
2026-12-15 claude: guard may also kill programs listed in localModels.killNames (src/guard.ts, localgate.ts, docs, test)
2026-12-16 claude: autobots starts LM Studio and loads its model itself (src/providers/lmstudio.ts, registry.ts, test)
2026-12-16 claude | local load abort now says what it was waiting for | src/providers/localgate.ts, test/localgate.test.ts
2026-12-16 claude | Activity-page registry test no longer asks builtin providers | test/providers.test.ts
2026-12-17 claude: Requests table gets an Is local column (src/requests.ts, src/providers/registry.ts, ui/views/requests.js, i18n), changelog
