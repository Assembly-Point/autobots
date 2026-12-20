# Security policy

autobots runs AI coding agents on your computer, with access to your repositories and API keys, so we take security reports seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Report it privately through GitHub instead:
[Report a vulnerability](https://github.com/AldeRoberge/autobots/security/advisories/new).

Include what you found, how to reproduce it, and what an attacker could do with it. You should get a first answer within a week. Once a fix is out, we are happy to credit you in the advisory.

## Supported versions

Only the latest commit on `main` gets security fixes.

## Good to know

- The dashboard listens on `127.0.0.1` by default. Listening on other addresses (`"host": "0.0.0.0"`) requires a token, and the server refuses to start without one.
- API keys live in `data/keys.json` and `.env`, both gitignored. They are never sent to the browser or written to logs.
- Agents work in their own git worktrees, never in your checkouts, and diffs are scanned for secrets before they are committed.
- The optional hosted dashboard ([docs/hosting.md](docs/hosting.md)) is read only and behind Google sign-in.

## Logs, backups and recovery

- **Logs:** every action is one line in `data/events.jsonl` (also shown in the dashboard's Activity list, and in the console when started with `npm run up`). Each attempt's output and the engine's raw answers are kept per task (`node src/cli.ts why <id>`). Secrets are never written to these files.
- **What to back up:** the `data/` folder, with autobots stopped: `state.json` (tasks, goals, ideas), `config.json` (settings, token), `keys.json` (provider keys, a secret: keep the copy private), `events.jsonl` and `evidence/`. Everything else (`wt/` worktrees, caches) is rebuilt. Your repositories hold the real work: delivered changes are pull requests on GitHub, not files only autobots has.
- **A lost or damaged `data/state.json`:** autobots keeps one copy a day, the newest seven, as `data/state.json.bak-YYYY-MM-DD`, and moves an unreadable file aside as `state.json.bad-<time>` instead of overwriting it. Stop autobots, copy the newest good `.bak` over `state.json`, start it again. Without a copy, autobots starts empty and rediscovers your projects (Setup tab, *Scan this computer*); queued and blocked tasks are lost, delivered ones stay as pull requests.
- **A leaked token:** set a new `AUTOBOTS_TOKEN` (or `token` in `data/config.json`) and restart. Sessions are signed with a key derived from the token, so every browser and every other computer is signed out at once. A leaked provider key: revoke it at the provider, then replace it in the Providers tab or `data/keys.json`.
- **The hosted copy:** `wrangler rollback` returns the Worker to its previous version; rotating `INGEST_TOKEN`, `SESSION_SECRET` or removing an address from `ALLOWED_EMAILS` takes effect on the next request.
- **Network use:** a token shorter than 16 characters is refused whenever `host` is not `127.0.0.1` or `localhost`; the container's generated token is long enough.
