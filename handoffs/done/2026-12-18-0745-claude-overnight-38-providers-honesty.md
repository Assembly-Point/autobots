---
status: done
---
# Overnight loop, iteration 38: Providers and Statistics honesty

- **Agent:** claude (Opus 5.5), audit by a Haiku subagent
- **Asked at:** 2026-12-18 07:45
- **Finished at:** 2026-12-18 08:05

## Asked
Fourteenth audit round: Providers, Subscriptions, Usage and Statistics against "a number says where it comes from; never show an estimate as confirmed".

## Plan
- [x] A spend cap of 0 read as "reached" at once and paused the engine until next month: caps must be above 0, the box starts at 1 (test)
- [x] Statistics token total: "~" and "partly estimated" when any call was estimated (test)
- [x] Providers "Share of" toggle in the link (`#providers?share=tokens`), and such a link opens the charts (test)
- [x] Playwright: toggle, URL, reload keeps it
- [x] French and Spanish for the usage lines and spend notes built on the server

## Decisions
- Server-built usage lines ("nothing sent in 24 h", "no published limit", spend notes): catalog patterns for each form, since the translator already translates captured parts; checked in the browser. Multi-line tooltips stay English.
- Hard-coded OpenAI list prices for "money saved": no as-of date in the repo to show, backlog.

## Files touched
`src/spend.ts`, `src/stats.ts`, `ui/views/accounts.js`, `ui/views/stats.js`, `ui/views/providers.js`, `ui/views/providers-overview.js`, `ui/lib/listurl.js`, `test/accounts.test.ts`, `test/stats.test.ts`, `test/listurl.test.ts`, fr/es catalogs, `.overnight/*`, `CHANGELOG.md`.

## Changelog line
A $0 spend cap no longer pauses engines; estimated token totals are marked; the Providers chart choice is kept in the link.

## Retro
- Duration: 20 min. Verified how: unit tests, Playwright on the sandbox.
- Wasted time on: the Haiku auditor (Explore type) made a read-only call to the desktop app list: harmless, but auditors should get a narrower agent type.
- Perfect? yes. Follow-up: structured usage text (backlog).
