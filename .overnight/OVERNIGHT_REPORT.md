# Overnight report

Run started 2026-12-18 01:32 Québec time at commit `f38cec0`. This report is rewritten as the run goes; the latest numbers are at the top.

## Where it stands (iteration 15, 03:15)

Merged on main: #87, #91, #98, #101, #102, #103, #105, #106, #107. Iteration 15 is the open PR.
Nothing was deployed, no folder was renamed or moved, and no test was skipped or disabled.

## Against the baseline (measured)

| | Baseline (`f38cec0`) | Now (iteration 15) |
|---|---|---|
| Tests | 855 (854 pass, 1 todo, 0 fail) | 908 (907 pass, 1 todo, 0 fail) |
| Lint | 461 files, 0 errors | 527 files, 0 errors |
| Typecheck | clean | clean |
| Pages with stray "null" text (16 pages × 2 widths) | 32 of 32 | 0 |
| Cropped texts found by the DOM scan | 2 places | 0 |
| Horizontal scroll on a page | 0 | 0 |
| Console errors on 16 pages | 0 | 0 |
| `/api/state` time | 3.7 ms avg | 3.6 ms avg |

`/api/state` grew from 92 KB to 150 KB, but that is the sandbox's data (116 seeded tasks), not the code: not comparable.

## What changed for the user (qualitative)

- **Honest status**: Home and project pages no longer say "starting" when nothing can start (engine waits, approval waits, paused projects); the Agents card says "No agent working" when that is true; a merge that fails says why.
- **Nothing lost, nothing twice**: New task keeps its text and cannot be queued twice; the top box cannot queue twice from Enter; task buttons show they are working; Undo on cancel, chat delete and saved prompts; Undo works even under a dialog.
- **Coming back**: a "Since you last looked" card on Home; links keep the list (Tasks, Ideas, Branches, Activity filters in the URL); "Edit as a new task".
- **Many tasks at once**: Tasks shows 100 at a time; tick boxes on Queued and Blocked with Cancel N (Undo) and Retry N; Approve all respects the project you are looking at.
- **Phones**: Settings tabs wrap, bigger touch targets, counts in words, header keeps the page name, Setup copy buttons copy only commands.
- **Keyboard and screen readers**: rows open with Enter, the task panel takes and returns focus, shortcuts no longer fire behind dialogs, "Go to… Ctrl K" is visible.
- **Stale clicks**: approve and cancel on a task that moved on answer 409 with the reason.

## How it was checked

Every UI change was looked at in Chrome (Playwright) on a sandbox runner at 1400 and 390 px, light and dark where it mattered, with state injected or requests intercepted so nothing real was queued. Logic changes have tests next to them (`away`, `taskdiff`, `cmdhint`, `listurl`, `cmdmode`, `merge-fail`, `server`). Seven Haiku audit rounds proposed findings; each was checked in the code before acting (two were false and were dropped).

## Still open (see BACKLOG.md)

- Server error classification by message text (`src/server.ts:266`), medium risk.
- "Still working…" feedback on long requests.
- Project tags jargon ("deploys", "local branch"), Ideas score formula only on hover.
- Phone Projects page shows two "Projects" headings.
- Task-detail dialog (row click) not in the URL.
