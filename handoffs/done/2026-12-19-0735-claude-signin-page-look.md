---
status: done
---
# Sign-in page look

Asked: make every landing of every app with Google sign-in nicer (logo, blurred app backdrop). Brief: /home/user/gate-kit/BRIEF.md, plus the favicon addition (inline data URI, same logo, loads signed out).

Plan
- [x] worker/src/lockedBrand.ts: logo (ui/icon.svg inlined), 128 px WebP backdrop from docs/images/agents.png, accent glow colour
- [x] handler.ts renderLockedPage: panel, app name as h1, Google button (href kept), status line only for real messages, "not set up" fallback kept
- [x] LOCKED_CSS inline; /locked.css route removed (nothing else used it)
- [x] favicon: inline data URI of the logo
- [x] renders checked at 390x844 and 1440x900 (/home/user/gate-kit/autobots-phone.png, autobots-desktop.png)
- [x] typecheck, npm test (1034 pass, 0 fail)

Decisions
- Dark panel in both colour schemes (the reference is dark only).
- The backdrop is very dark because the source screenshot is a dark UI; blur keeps it dark. Left as in the reference.

Files touched
- worker/src/handler.ts, worker/src/lockedBrand.ts, CHANGELOG.md, handoffs/done/2026-12-19-0735-claude-signin-page-look.md

Changelog line
- Sign-in page: logo, app name and Google button over a blurred picture of the dashboard, no captions; favicon inlined.

Retro
- Duration: about 40 min. Verified how: two Playwright renders, typecheck, npm test. Perfect? no (the button overflow was caught only by looking at the render).
