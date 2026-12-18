# Overnight report

Run started 2026-12-18 01:32 Québec time at commit `f38cec0`. This report is rewritten as the run goes; the latest numbers are at the top.

## Where it stands (iteration 39, 05:45)

Merged on main: #87, #91, #98, #101, #102, #103, #105, #106, #107, #108, #109, #110, #111, #112, #113, #114, #115, #116, #117, #118, #119, #120, #121, #122, #123. Open: #124 (iteration 38).
Nothing was deployed, no folder was renamed or moved, and no test was skipped or disabled.

## Against the baseline and the previous report (measured)

| | Baseline (`f38cec0`) | Iteration 29 | Now (iteration 39) |
|---|---|---|---|
| Tests | 855 (854 pass, 1 todo, 0 fail) | 916 (915 pass) | 927 (926 pass, 1 todo, 0 fail) |
| Lint | 461 files, 0 errors | 557 files | 579 files, 0 errors |
| Typecheck | clean | clean | clean |
| Pages with stray "null" text (16 pages × 2 widths) | 32 of 32 | 0 | 0 (iteration 29 scan) |
| `/api/state` time (5 calls, sandbox) | 3.7 ms avg | 4.3 ms | 5.5 ms avg (4.2 to 7.5, noisy; now also runs the watchdog rules) |

`/api/state` is 140 KB in the sandbox: the size follows the data, not the code.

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
- **Morning after** (iterations 32 to 36): a merge that failed is listed under "Could not merge" with Merge again, is never pruned from history and is counted apart on the welcome-back card; Activity survives a restart; Branches never claims "Merged" when git could not check; durations read "9d 2h".
- **Stuck work is visible** (iteration 37): a task with no progress for hours or days says "No progress for …" or "Waiting for …" in red and stops spinning.
- **Safer forms** (iteration 35): New task cannot be queued twice even after Esc, refusals say what to do, a replaced draft can be restored; settings import refuses a wrong file and does not duplicate saved prompts.
- **Money and estimates** (iteration 38): a $0 spend cap no longer pauses an engine for the month; estimated token totals are marked; provider usage lines are translated.
- **Fewer dead ends**: Retry all skips tasks whose project is gone; Retry in the task details says why it is off; settings import names what it skipped; closing details opened from a menu no longer throws.

## How it was checked

Every UI change was looked at in Chrome (Playwright) on a sandbox runner at 1400 and 390 px, light and dark where it mattered, with state injected or requests intercepted so nothing real was queued. Logic changes have tests next to them (`away`, `taskdiff`, `cmdhint`, `listurl`, `cmdmode`, `merge-fail`, `server`, `gitwhy`, `log-restore`, `branches`, `store-prune`, `watchdog`, `stats`, `accounts`). Fourteen Haiku audit rounds and three story rounds proposed findings; each was checked in the code before acting (two were false and were dropped).

## Still open (see BACKLOG.md)

- For Alex to decide: should a picked idea wait for your approval before it becomes a task (new step, changes autoQueue)?
- Home "Needs your attention" and "Could not merge" have no "Show N more" cap (medium).
- "Money saved" uses OpenAI list prices with no as-of date; the subscription projection line is labelled only in its tooltip (low).
- Checked by code review only: Ask AI refresh after a real turn, the chart tip on a real touch screen, Try again and the git sentences on a real failing push (the sandbox repos have no remote).
