---
status: done
---
# Overnight iteration 123: Ask AI retry and New task

Asked: overnight product loop (Alex). This iteration: Ask AI audit findings.

Plan
- [x] Ask again on a failed turn, keeping the question
- [x] show errors even after partial answers; list failure reasons as text
- [x] New task from an answer (question plus answer prefilled)
- [x] fr/es strings, fix "1 modèles" count

Decisions: retry only when nothing answered (a partial answer already has content). New task uses the project page's project, else the dialog's default.

Files touched: ui/panels/ask.js, ui/app.css, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, CHANGELOG.md, .overnight/*

Changelog line: Ask AI: Ask again and New task.

Retro
- Duration: about 30 min. Verified how: Playwright with faked /api/ask, desktop en and phone fr; typecheck, lint, i18n tests.
- Wasted time on: nothing notable. Faster next time: reuse i123/ask.mjs.
- Perfect? yes. Follow-up: none.
