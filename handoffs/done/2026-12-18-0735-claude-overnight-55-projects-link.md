---
status: done
---
# Overnight loop, iteration 55: Projects filter and sort in the link

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 07:25
- **Finished at:** 2026-12-18 07:35

## Asked
Iteration 54 audit: the Projects table kept its filter and sort only in memory, against the rule that every filter lives in the URL.

## Plan
- [x] `#projects?q=dirty&sort=-pushed`: the table writes its filter and sort to the link on each repaint (priority order writes nothing)
- [x] A pasted link or Back sets the table from the link; going back through the sidebar keeps what you had
- [x] listurl test; Playwright: link to table, edit to link, sidebar round trip, no page errors

## Files touched
`ui/lib/listurl.js`, `ui/views/projects/table.js`, `test/listurl.test.ts`.

## Retro
- Duration: 10 min. Verified how: listurl tests, lint, typecheck, Playwright.
- Perfect? yes.
