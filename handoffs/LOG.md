# One-line changes

Fixes too small for a handoff file. One line each, newest at the bottom: `YYYY-MM-DD HH:MM <agent>: what (files)`.

2026-12-10 claude: add gpt-6.2 to Codex chat model list (src/chats.ts), changelog
2026-12-14 claude: fixed 3 failing tests (loose handoffs moved to handoffs/done/, gemini tests ignore shell keys) | handoffs/, test/, AGENTS.md
- 2026-12-14 claude: gateway chat answers send x-autobots-cost-usd when the price is known (src/routes/gateway.ts, test).
2026-12-15 claude: guard may also kill programs listed in localModels.killNames (src/guard.ts, localgate.ts, docs, test)
2026-12-16 claude: autobots starts LM Studio and loads its model itself (src/providers/lmstudio.ts, registry.ts, test)
2026-12-16 claude | local load abort now says what it was waiting for | src/providers/localgate.ts, test/localgate.test.ts
2026-12-16 claude | Activity-page registry test no longer asks builtin providers | test/providers.test.ts
- 2026-12-17 claude: free tiers report cost 0 (src/pricing.ts, test/gateway.test.ts)
2026-12-18 06:50 claude: null in Ask AI (ui/panels/task-chat.js) and the project picker (ui/shell/command.js) fixed; both paths were read in code, not seen in the UI (open an empty task chat and an ambiguous Ask AI request to see them).
2026-12-18 06:58 claude: inline font sizes in usage, accounts, connection and new-task dialogs now use --fs-lg and --fs-xs (ui/views/*.js, ui/dialogs/*.js)
2026-12-18 07:50 claude: New task with no projects shows 'No project yet' + Find my projects instead of an empty form (ui/dialogs/new-task.js, ui/lib/i18n/fr.js, es.js)
