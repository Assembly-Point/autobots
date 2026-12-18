# Iteration 26: several computers (2026-12-18, 04:17-04:24 Québec time)

1. **Inspected:** a Haiku story agent traced Karim's journeys (desktop + laptop linked); each finding checked in the code.
2. **Discovered:** counts that skip the linked lists shown under them; an offline computer's tasks shown as live; raw socket errors; "today" vs "24h" for one number, linking to an unscoped list; "loop" jargon and raw ids; an empty project list when queuing on a computer without projects.
3. **Changed:** see BACKLOG iteration 26.
4. **Why:** with two computers, knowing what is live and where things run is the whole point of the page.
5. **Files:** `ui/views/peer-tasks.js`, `ui/views/tasks.js`, `ui/views/team.js`, `ui/views/computers.js`, `ui/dialogs/new-task.js`, i18n.
6. **Tests:** lint, typecheck, full suite 911 (910 pass, 1 todo, 0 fail).
7. **Verified:** Playwright with an injected offline laptop: Open count 7 = 6 local + 1 linked; the laptop row dimmed, no spinner, "Last known: Running", "last seen 2h 0m ago" (screenshot looked at); Agents and Computers say "Not reachable" with the raw error in the title.
8. **Against baseline:** 6 more issues closed.
9. **Regressions:** none seen.
10. **Remaining:** open a remote task; stale peer feed on the server.
11. **Next:** check the remote task route, then a server-side look at the stale feed.
