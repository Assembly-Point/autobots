---
status: done
---

# Copy for AI on every error
- **Agent:** claude (Sonnet 5.5)
- **Asked at:** 2026-12-11 14:00 (local)
- **Finished at:** 2026-12-11 14:15

## Asked
Apply the vvd UX rule: every error is shown to the user, and each error surface has a "Copy for AI" button copying a redacted, ready-to-paste prompt. Replace "Copy error".

## Plan
- [x] audit error surfaces (toast(err), IDE error card, boot load failure, uncaught errors)
- [x] one prompt builder (`ui/lib/ai-prompt.js`) and one button (`ui/lib/error-report.js`)
- [x] wire into toast errors, IDE card, boot screen; uncaught errors and unhandled rejections now show a toast
- [x] test for the builder, typecheck, lint
- [x] changelog line

## Decisions
- Every `toast(msg, true)` gets the button, so the 60+ existing callers are covered without edits. `api()` records status, URL and body of the failure, matched to the toast by message (30 s window).
- Build and version come from `/api/health` at click time. Last 10 actions = clicks and hash changes, kept in memory only.
- Reused existing i18n keys ("Copied", "Copy failed"); added fr and es.

## Files touched
`ui/lib/ai-prompt.js`, `ui/lib/error-report.js`, `ui/lib/api.js`, `ui/lib/dialog.js`, `ui/views/ide.js`, `ui/shell/boot.js`, `ui/app.js`, `ui/lib/i18n/fr.js`, `ui/lib/i18n/es.js`, `ui/app.css`, `test/ai-prompt.test.ts`

## Changelog line
Added under 2026-12-11.

## Retro
- **Duration:** about 15 min.
- **Verified how:** test/ai-prompt.test.ts, typecheck, lint, live toast in the preview with the copied text read back (tmp/copy-for-ai-toast.png).
- **Wasted time on:** other (python heredocs were rewritten by a hook; used Edit/Write).
- **Faster next time:** use Edit for source changes.
- **Perfect?** no: spinners and inline `.err` text in other views (e.g. `f-det.err`, `sub-warn.err`) have no button; they are not banners/toasts.
- **Follow-up:** none required.
