# Iteration 51

1. Inspected: task log dialog polling and the "delivered" counts on Home, Agents, Computers and the welcome-back card.
2. Found: the dialog re-sent every attempt's full log every 2 s, even for finished tasks; "delivered in 24h" counted merge-failed work that the welcome-back card lists as "could not merge".
3. Changed: 15 s pace for finished tasks (Retry goes back to 2 s), 200 kB cap per attempt; one server predicate for merge-failed, used by the 24 h and 7 day counts.
4. Why: idle network load on long tasks; two counts that disagree on the same screen.
5. Files: `ui/dialogs/task-detail.js`, `src/routes/tasks.ts`, `src/views.ts`, `src/store.ts`, `test/views.test.ts`.
6. Tests: views/store/away tests 21 pass (1 new); lint, typecheck clean; full suite below.
7. Verification: unit tests; no visual change.
8. Versus baseline: requests from an open log dialog on a finished task: 30 per minute before, 4 after (by the timer values).
9. Regressions: none seen.
10. Remaining: running cancel undo (medium), select-all scope (low), Ideas score sort beyond 40 (low), offline peers (medium).
11. Next: select-all scope on Tasks.
