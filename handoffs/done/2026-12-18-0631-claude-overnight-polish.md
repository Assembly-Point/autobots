---
status: done
---
# Overnight product loop, first iteration: port env, text size, sidebar null

- **Agent:** claude (Haiku 5.5)
- **Asked:** "Run overnight product improvement loop" (continuous audit and improvement, from the project thread). Read as: one bounded iteration on the open follow-ups in OPEN.md, verified, shipped to claude/project-thread-s48q3q.
- **Asked at:** 2026-12-18 06:31 UTC
- **Finished at:** 2026-12-18 06:40 UTC

## Plan
- [x] baseline: npm run check (855 tests, 854 pass, 1 skipped)
- [x] AUTOBOTS_PORT env var (item 14 in OPEN), tests, docs/configuration.md
- [x] Text size applies to the 48 hard-coded font sizes in ui/app.css (nearest token)
- [x] Sidebar showed the text "null" when no project was found
- [x] changelog lines (en + fr), OPEN and MEMORY updated
- [x] npm run check passes after changes
- [ ] screenshots of data-filled views (only empty states were available)
- [ ] commit, push to claude/project-thread-s48q3q, open PR

## Decisions
- Port precedence: --port > AUTOBOTS_PORT > config file > 4790, same as AUTOBOTS_HOST. Invalid values are ignored.
- Sizes between tokens go to the nearest token; 34px, 30px and 32px are left (listed in OPEN).

## Files touched
- `src/config.ts`, `test/config.test.ts`, `docs/configuration.md`
- `ui/app.css`, `ui/shell/sidebar.js`
- `CHANGELOG.md`, `handoffs/OPEN.md`, `handoffs/MEMORY.md`

## Changelog line
Text size scales small labels; sidebar no longer shows "null"; AUTOBOTS_PORT sets the port (en and fr in CHANGELOG.md).

## Retro
- **Duration:** about 10 minutes of work.
- **Verified how:** npm run check (lint, typecheck, 856/857 pass, 0 fail); playwright screenshots before and after at 1280 and 390 wide (empty states only); sidebar null text node checked in the browser.
- **Wasted time on:** missing node_modules (npm ci fixed it).
- **Faster next time:** seed a throwaway home with projects and tasks so screenshots show real content.
- **Perfect?** no. Screenshots show empty views only, and the font change was not checked on a data-filled task feed.
- **Follow-up:** see the new lines in `handoffs/OPEN.md` (3 leftover px sizes, duplicate tokens, duplicate Projects heading, other replaceChildren nulls).
