---
status: done
---

# Free image APIs behind the gateway
- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-14 14:45 (local)
- **Finished at:** 2026-12-14 15:10

## Asked
Find free image APIs and wire them in like the free text providers ("textr" read as "text").

## Plan
- [x] scout providers, confirm request shapes
- [x] `src/images.ts` + `imageRoute` failover, tests, docs, changelog
- [x] one live call per configured backend
- [x] checks pass (3 failures predate this task); committed; on `main`

## Decisions
- Order: Cloudflare, Pollinations, AI Horde (opt-in, strangers' computers), then OpenAI/xAI/Gemini.
- `gateway.imageChain` / `freeImages` are not used: the `gateway` config is not loaded by `Config`.
- Skipped: Gemini images, Hugging Face, Together (no free tier found).

## Files touched
- `src/images.ts` (new), `src/passthrough.ts`, `src/routes/gateway.ts`, `test/passthrough.test.ts`, `docs/`, `CHANGELOG.md`

## Changelog line
Images can now be made for free (see `CHANGELOG.md`, 2026-12-14).

## Retro
- **Duration:** 25 minutes.
- **Verified how:** tests (`test/passthrough.test.ts`, 13 pass); live Cloudflare image; Pollinations answered 401; AI Horde not called live.
- **Wasted time on:** ambiguous ask (looked for a "textr" repo).
- **Faster next time:** edit regex-heavy code with the Edit tool.
- **Perfect?** no: Pollinations key rejected, AI Horde untested live.
- **Follow-up:** new Pollinations key at enter.pollinations.ai (in `OPEN.md`).
