# Iteration 57

1. Inspected: how providers are disabled (config.json `disabledProviders`, read once into the registry).
2. Found: no way to turn one off from the dashboard; the overview line was a dead end.
3. Changed: new endpoint (live and saved), Turn off / Turn on buttons with Undo.
4. Why: stopping a provider that misbehaves or costs money should be one click.
5. Files: `src/providers/registry.ts`, `src/routes/accounts.ts`, `src/cli.ts`, `ui/views/providers.js`, `ui/views/providers-overview.js`, `test/server.test.ts`.
6. Tests: server provider tests 8 pass (1 new); lint, typecheck clean.
7. Verification: Playwright on the sandbox: off, "Turn on" offered twice (row and overview), Undo back to ok; config.json back to `[]`.
8. Versus baseline: n/a.
9. Regressions: none seen.
10. Remaining: Android notifications (medium), goal per project and cancel (medium), renamed default branch (medium), spend source (large).
11. Next: goals aimed at one project.
