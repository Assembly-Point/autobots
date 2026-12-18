---
status: done
---
# Overnight loop, iteration 47: fixes from a fresh audit of six views

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 11:55
- **Finished at:** 2026-12-18 12:20

## Asked
Backlog nearly empty: two Haiku auditors read Ideas, Team, Computers, Request log, Ask AI and Carte as real users. I checked each finding in the code and fixed the ones that held.

## Plan
- [x] Ask AI: a message refused before the answer started (busy, offline) was cleared and lost; it goes back in the box. Enter while answering says the message is kept
- [x] Carte: header and caller totals stopped at the last 300 requests; they now come from the day's full totals (test added)
- [x] Carte: empty day says so with a link to set a tool up; the details panel spans the width on phones
- [x] Team: "need you" in Reports said 5 when more were waiting; shows the real count and "N more need you"
- [x] Computers: "delivered in 24h" opened every finished task ever; now limited to the last 24 h. Paused no longer in the running colour
- [x] Ideas: with no project, said "Resume scouts"; now "Add a project"
- [x] Request log: the app filter is kept in the link
- [-] Not done: Carte "Free" for unpriced providers (needs a server field), Ideas capped at 40 (payload change), offline marker on Request log

## Files touched
`ui/views/{ide,carte,team,computers,ideas,requests}.js`, `ui/lib/listurl.js`, `ui/app.css`, `src/graph.ts`, `src/routes/gateway.ts`, `test/graph.test.ts`, fr/es catalogs.

## Retro
- Duration: 25 min. Verified how: graph test, lint, typecheck, full tests (930, 0 fail), screenshots of Carte/Team/Computers desktop and phone.
- Faster next time: auditors with a narrow scope and "quote the code" found 15 items, about 10 real.
- Perfect? yes.
