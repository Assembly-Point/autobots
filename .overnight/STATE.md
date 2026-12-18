# Overnight loop state (untracked; local only)

Updated: 2026-12-18 ~07:55 UTC. Authorized by Alex; continue until Alex says stop.

## PRs (all on Assembly-Point/autobots, all assigned to AldeRoberge)
- #86 claude/project-thread-s48q3q: AUTOBOTS_PORT, text size on small labels, null in sidebar, duplicate Projects heading on phone, null in Ask AI/project picker. CI green on a98b550, mergeable clean. Not merged.
- #100 claude/font-size-tokens (base #86): dialog headings use tokens. CI green on 6d86df0. Not merged.
- #104 claude/new-task-no-projects (base #100): New task with no projects explains and links. CI pending.

## Done this loop
- baseline checks, screenshots (light/dark, desktop/phone), seeded demo (paused, no runs)
- first-run and empty-state walk: home, setup (onboarding), projects, tasks, Ask AI (opened only, not sent)

## Open
- 34/30/32px numbers in ui/app.css sub-view (needs new token + real account data)
- Ask AI and project picker null paths: verified in code only
- Ask AI with no projects: not sent (intake calls a provider)
- French/Spanish of the new dialog strings not seen rendered

## Rules kept
- no claude CLI runs from demo data (seeded tasks were paused and marked blocked after one accidental start)
- demo servers on ports 4800-4802 are throwaway, roots empty
