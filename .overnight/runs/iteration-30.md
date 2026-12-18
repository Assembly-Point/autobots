# Iteration 30: Ask AI links (2026-12-18, 04:58-05:10 Québec time)

1. **Inspected:** the medium backlog item "Ask AI project and chat not in the address".
2. **Discovered:** a reload kept the chat only through sessionStorage (same tab), and a copied link always opened the first project with a blank chat.
3. **Changed:** `ui/views/ide.js` writes `#ide?repo=…&chat=…` whenever the chat view is painted, reads it when the page is built (and when a pasted link changes it), opens a linked chat in its own project or under "No project", and says when the chat is gone. Ask AI in the header still opens a blank chat. `ui/lib/listurl.js` gets the `ide` keys.
4. **Why:** "every page, tab and open item is in the URL" (AGENTS.md); sharing or bookmarking a conversation should work.
5. **Files:** `ui/views/ide.js`, `ui/lib/listurl.js`, `test/listurl.test.ts`, i18n.
6. **Tests:** listurl 7/7 (one new); lint, typecheck, full suite.
7. **Verified:** Playwright on the sandbox with two empty chats made through the API (no model called): plain `#ide` → `?repo=demo-web`; chat link → its project, row highlighted; no-project chat → "No project"; `?repo=empty-app` → that project; unknown chat → info toast and a blank chat; clicking a project updates the address; header Ask AI → `#ide`, No project. Fresh loads at 1400 and 390 px. A first run found that changing the link while on Ask AI put the old chat back: fixed by clearing the current chat until the linked one is read.
8. **Against baseline:** 1 more issue closed.
9. **Regressions:** none seen.
10. **Remaining:** Carte selection in the address; Carte nodes by keyboard.
11. **Next:** merge #117 and the iteration 29 and 30 PR.
