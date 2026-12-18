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
- 2026-12-17 claude: free tiers report cost 0 (src/pricing.ts, test/gateway.test.ts)
2026-12-18 06:50 claude: null in Ask AI (ui/panels/task-chat.js) and the project picker (ui/shell/command.js) fixed; both paths were read in code, not seen in the UI (open an empty task chat and an ambiguous Ask AI request to see them).
2026-12-18 06:58 claude: inline font sizes in usage, accounts, connection and new-task dialogs now use --fs-lg and --fs-xs (ui/views/*.js, ui/dialogs/*.js)
- 2026-12-18 claude: selftest waited a fixed 1.5 s on Windows for the state write; now waits for the file to show the cancel (src/selftest.ts).
- 2026-12-18 claude: files test made `.GIT` with a plain mkdir, which fails on Windows where it is the `.git` folder just made (`test/files.test.ts`).
- 2026-12-18 claude: Setup shows no Remove on the only project folder instead of a disabled button whose reason was hover-only (ui/views/setup.js, i18n).
- 2026-12-18 claude: state frame reads the machine summary once instead of twice (src/server.ts).
- 2026-12-18 claude: Providers list heading says "Your providers" with an answering/listed count (ui/views/providers.js, i18n, CHANGELOG).
- 2026-12-18 claude: Statistics says calls reported no token count instead of drawing an empty 0 to 1 token chart (ui/views/stats.js, i18n).
- 2026-12-18 claude: Statistics quality chart end labels no longer overlap each other or the last day label (ui/views/stats.js).
- 2026-12-18 claude: a Retrying task's reason ends with when that try was, and row-note titles no longer stringify elements (ui/components.js, i18n, CHANGELOG).
- 2026-12-18 claude: Ideas says when scouts start again at the daily limit, rows say held by the limit, and an empty tab links to one with ideas (ui/views/ideas.js, i18n, CHANGELOG).
- 2026-12-18 claude: Team gets an "N queued" chip that opens the queue (ui/views/team.js).
- 2026-12-18 claude: settled the open product decisions, moved from OPEN.md to MEMORY.md "Decisions" (handoffs only).
- 2026-12-18 claude: main's handoff test failed after a merge of old branches re-added 5 loose copies of handoffs already filed in done/ and pending/; removed the duplicates. Files: handoffs/2026-12-0{1,2,5}-*.md
- 2026-12-18 claude: overnight iter 100, fr/es patterns for the common Activity log lines (ui/lib/i18n/fr.js, es.js, test/i18n.test.ts).
- 2026-12-18 claude: overnight iter 101, token form says why it appears; empty Pause button hidden (ui/lib/api.js, ui/app.css, i18n).
- 2026-12-18 claude: overnight iter 102, Activity page in French and Spanish; pattern order prefers fixed-text starts (ui/lib/i18n.js, ui/views/activity.js, i18n, test/i18n.test.ts).
- 2026-12-18 claude: overnight iter 103, Settings section dot: reason and count on the row hover (ui/views/settings-frame.js, i18n).
- 2026-12-18 claude: overnight iter 105, goal list items keyboard reachable, Projects grip header named (ui/components.js, ui/views/projects/table.js, i18n).
- 2026-12-18 claude: overnight iter 106 (Haiku phone persona in French): provider names under Test now, Retry with in the row menu, Ideas paused repetition, engine notes translated.
- 2026-12-18 claude: overnight iter 107, task details dialog: Retry only once stopped, Cancel task while it can run (ui/dialogs/task-detail.js).
- 2026-12-18 claude: overnight iter 108, Activity rate tile says "of attempts worked" (ui/views/activity.js, i18n).
- 2026-12-18 claude: overnight iter 112, delivered task rows say how many screenshots they have (ui/components.js, i18n).
- 2026-12-18 claude: overnight iter 114, header pill says Waiting when every engine is out, with the return time in its tooltip (ui/shell/render.js, i18n).
- 2026-12-18 claude: overnight iter 118, Approve all count and per-project tip, Approve in task details, open tasks say where their change goes (ui/views/tasks.js, ui/dialogs/task-detail.js, i18n).
- 2026-12-18 claude: overnight iter 120, watchdog flags a pushed branch whose PR was never opened (src/watchdog.ts, test/watchdog.test.ts).
- 2026-12-18 claude: overnight iter 122, goal card planning progress, goal label tooltip (ui/components.js, i18n).
