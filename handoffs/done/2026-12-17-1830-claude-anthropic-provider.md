---
status: done
---
# Add Anthropic Claude as a provider
- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-17 18:30 (UTC)
- **Finished at:** 2026-12-17 19:00 (UTC)

## Asked
Let autobots call the Claude API with the user's own key, as a new provider.

## Plan
- [x] native Messages API adapter (`src/providers/anthropic.ts`), selected by `protocol: 'anthropic'`
- [x] built-in `anthropic` provider, key from `ANTHROPIC_API_KEY` only
- [x] prices for current Claude models, credit-balance errors count as quota
- [x] tests, docs, changelog

## Decisions
- Native `/v1/messages` instead of Anthropic's OpenAI-compatibility layer: it has no tool-use parity and is meant for testing.
- Default model `claude-sonnet-5-5` ($2/$10), fallback `claude-haiku-5-5`. Change it on the Providers tab. Priority 85 and paid, so free providers still go first.
- No `ANTHROPIC_MODEL` / `ANTHROPIC_BASE_URL` env support: Claude Code sets them for itself. The proxy override is `AUTOBOTS_ANTHROPIC_BASE_URL`.
- Non-streaming only, `max_tokens` 16000, no temperature or thinking params (newer models reject or default them).

## Files touched
`src/providers/{anthropic,client,builtin,registry,types}.ts`, `src/pricing.ts`, `test/anthropic-provider.test.ts`, docs, `ui/state.js`, `.env.docker.example`, `CHANGELOG.md`

## Changelog line
Anthropic Claude is now a provider (see CHANGELOG.md).

## Retro
- **Duration:** about 30 minutes.
- **Verified how:** tests (anthropic-provider, more-providers, full suite), typecheck, lint. No live call: no key in this session.
- **Wasted time on:** other (the sandbox sets ANTHROPIC_BASE_URL, which hijacked the first test run).
- **Faster next time:** nothing.
- **Perfect?** no: never called the real API.
- **Follow-up:** set `ANTHROPIC_API_KEY`, then run the Test button on the Providers tab.
