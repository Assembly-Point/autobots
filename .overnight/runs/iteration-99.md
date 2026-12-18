# Iteration 99

1. Inspected: the whole UI in French, 17 pages, desktop and phone, every details opened (text, title, aria-label, placeholder).
2. Found: half-translated sentences from one-word catalog patterns; text box labels never translated; sentences with an added full stop and multi-line tooltips missed; "1.75 hours"; ~45 server-built strings without keys.
3. Changed: weak-pattern rule, tr() fallbacks (full stop, lines, name lists), textarea attributes, chart step names, catalog keys, switch tooltip layout.
4. Why: the product is French first; a mixed sentence reads as broken.
5. Files: ui/lib/i18n.js, ui/lib/i18n/fr.js, es.js, ui/views/projects/facts.js, switches.js, providers-overview.js, test/i18n.test.ts.
6. Tests: i18n tests 12 pass (2 new); full suite before PR.
7. Verification: scan before and after; Projects screenshot in French; switch titles and textarea labels read back.
8. Versus baseline: flagged lines 91 to about 25.
9. Regressions: none seen (English untouched: lang en returns early).
10. Remaining: server-built Activity log lines (low), 401 reason (low).
11. Next: open the PR, then a fresh audit.
