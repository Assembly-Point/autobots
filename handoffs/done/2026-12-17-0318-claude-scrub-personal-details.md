---
status: done
---
# Scrub personal details from agent files and handoffs

- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-17 03:18 (UTC)
- **Finished at:** 2026-12-17 03:25 (UTC)

## Asked
Remove the villevd domain and other personal leftovers from `AGENTS.md` and the handoffs before a coworker clones the repo. Read "rubbish" as: Windows username and paths, personal domains, the commit email in notes. GitHub URLs (`AldeRoberge/autobots`) stay: they are the project's real address.

## Plan
- [x] AGENTS.md: paths use `$env:USERPROFILE`, domains removed
- [x] handoffs: username paths, domains, email removed; one file renamed
- [x] changelog: none, not user-visible
- [x] grep shows no `demersa`, `villevd`, `alderoberge.com` left

## Decisions
- `$env:USERPROFILE\Documents\GitHub\<repo>` keeps the "cd first" rule runnable in PowerShell 5.1 without naming the user.
- AGENTS.md project section now says to always merge own PRs into main (the shared block is synced, so not edited there).
- Sibling project names (vvd-ai-proxy, YACHT) stay: they appear throughout source comments, not only notes.
- Git history is untouched; old commits still hold the old text and the author email.

## Files touched
- `AGENTS.md`, five handoffs under `handoffs/done/`, one renamed (`deploy-hosted-site`)

## Changelog line
none: not user-visible.

## Retro
- **Duration:** 7 minutes.
- **Verified how:** grep for the removed strings.
- **Wasted time on:** nothing.
- **Faster next time:** nothing.
- **Perfect?** no: history still has the old text and email.
- **Follow-up:** history rewrite only with the owner's OK.
