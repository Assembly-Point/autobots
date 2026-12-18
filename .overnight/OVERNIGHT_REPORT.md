# Overnight report

Run started 2026-12-18 01:32 Québec time at commit `f38cec0`. This report is rewritten as the run goes; the latest numbers are at the top.

## Where it stands (iteration 29, 04:55)

Merged on main: #87, #91, #98, #101, #102, #103, #105, #106, #107, #108, #109, #110, #111, #112, #113, #114, #115, #116. Open: #117 (iterations 27 and 28), then iteration 29.
Nothing was deployed, no folder was renamed or moved, and no test was skipped or disabled.

## Against the baseline and the previous report (measured)

| | Baseline (`f38cec0`) | Iteration 22 | Now (iteration 29) |
|---|---|---|---|
| Tests | 855 (854 pass, 1 todo, 0 fail) | 910 (909 pass) | 916 (915 pass, 1 todo, 0 fail) |
| Lint | 461 files, 0 errors | 539 files | 557 files, 0 errors |
| Typecheck | clean | clean | clean |
| Pages with stray "null" text (16 pages × 2 widths) | 32 of 32 | 0 | 0 |
| Cropped texts found by the DOM scan | 2 places | 0 | 0 |
| Horizontal scroll on a page | 0 | 0 | 0 |
| `/api/state` time (5 calls, sandbox) | 3.7 ms avg | 4.3 ms | 4.3 ms (2.9 to 7.1, noisy) |

`/api/state` is 146 KB in the sandbox (116 seeded tasks): the size follows the data, not the code.

## What changed for the user (qualitative)

- **Honest status**: Home and project pages no longer say "starting" when nothing can start (engine waits, approval waits, paused projects); the Agents card says "No agent working" when that is true; a merge that fails says why.
- **Nothing lost, nothing twice**: New task keeps its text and cannot be queued twice; the top box cannot queue twice from Enter; task buttons show they are working; Undo on cancel, chat delete and saved prompts; Undo works even under a dialog.
- **Coming back**: a "Since you last looked" card on Home; links keep the list (Tasks, Ideas, Branches, Activity filters in the URL); "Edit as a new task".
- **Many tasks at once**: Tasks shows 100 at a time; tick boxes on Queued and Blocked with Cancel N (Undo) and Retry N; Approve all respects the project you are looking at.
- **Phones**: Settings tabs wrap, bigger touch targets, counts in words, header keeps the page name, Setup copy buttons copy only commands.
- **Keyboard and screen readers**: rows open with Enter, the task panel takes and returns focus, shortcuts no longer fire behind dialogs, "Go to… Ctrl K" is visible.
- **Stale clicks**: approve and cancel on a task that moved on answer 409 with the reason.
- **Numbers that say what they are** (iterations 17 to 22): list-price costs and money saved marked "est." with their source; the provider bar is "Quota left"; Carte totals stay current and say when autobots cannot be reached; Home says how many tasks need you instead of "Idle"; the Ideas link counts what it opens.
- **Long and background work**: buttons stay busy across live updates and say "Still working…" after 15 s; Ask AI keeps your place while an answer runs in the background and refreshes Changes and files after each answer.
- **More in the link**: the task-detail dialog, the Agents grouping, Computers counts.
- **Several computers** (iterations 26 and 27): task counts include the other computers; an offline computer's tasks are its dimmed "last known" list; a list that could not refresh says so; each remote task opens on its own computer.
- **Many projects** (iterations 28 and 29): a missing folder or broken clone shows an error instead of "clean"; Git actions touch only the ticked rows you can see; one failed row has Try again; a failed Git action says what happened and what to do next ("pull first"), with git's message one tap away; open changed-file lists refresh.
- **Fewer dead ends**: Retry all skips tasks whose project is gone; Retry in the task details says why it is off; settings import names what it skipped; closing details opened from a menu no longer throws.

## How it was checked

Every UI change was looked at in Chrome (Playwright) on a sandbox runner at 1400 and 390 px, light and dark where it mattered, with state injected or requests intercepted so nothing real was queued. Logic changes have tests next to them (`away`, `taskdiff`, `cmdhint`, `listurl`, `cmdmode`, `merge-fail`, `server`). Nine Haiku audit rounds and one story round proposed findings; each was checked in the code before acting (two were false and were dropped).

## Still open (see BACKLOG.md)

- Carte nodes by keyboard, Ask AI project and chat in the link (both touch delicate code: medium risk).
- Checked by code review only: Ask AI refresh after a real turn, the chart tip on a real touch screen, Try again and the git sentences on a real failing push (the sandbox repos have no remote).
