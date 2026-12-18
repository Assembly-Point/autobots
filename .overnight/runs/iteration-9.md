# Iteration 9: links that keep the list (2026-12-18, 03:15-03:45 Québec time)

1. **Inspected:** URL state of the Tasks list (AGENTS.md: every filter in the URL) and how the Ctrl+K palette is found.
2. **Discovered:** Tasks filter, project and search lived only in localStorage, so a shared link opened someone else's remembered filters. The palette, the only way to most pages outside the sidebar, had no visible entry.
3. **Changed:** `ui/lib/listurl.js` puts the filters after "?" in the hash, rewritten with `replaceState` (no history spam); `parseUrl` strips the query; `route()` applies it; remembered routes accept it. Sidebar gets "Go to… Ctrl K". Saved prompts: Undo when one replaces typed text, and offered in New task.
4. **Why:** links and Back must restore the view; a feature only reachable by a shortcut nobody sees does not exist for most users.
5. **Files:** `ui/lib/listurl.js` (new), `ui/panels/drawer.js`, `ui/shell/render.js`, `ui/views/tasks.js`, `ui/lib/prefs.js`, `ui/shell/sidebar.js`, `ui/app.css`, i18n, `test/listurl.test.ts` (new).
6. **Tests:** listurl 3/3, ui-prefs 6/6, lint, typecheck; full suite before merge.
7. **Verified:** see QA_RESULTS.
8. **Against baseline:** one AGENTS.md rule violation fewer; 0 console errors.
9. **Regressions:** none seen on the other routes.
10. **Remaining:** task-detail dialog not in the URL, bulk select on Tasks, saved prompts.
11. **Next:** toasts under modal dialogs; bulk select on Tasks.
