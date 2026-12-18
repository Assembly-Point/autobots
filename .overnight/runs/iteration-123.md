# Iteration 123: Ask AI recovery and hand-off

Inspected: ui/panels/ask.js (Haiku audit of the Ask AI panel, findings checked against the code).

Changed (ui/panels/ask.js, ui/app.css, i18n fr/es):
- Ask again on a turn where no model answered (error, every model failed, or stopped). It removes the failed turn and resends the same question.
- The error line shows even when some answers came back.
- Failed models and their reasons are listed as text when nothing answered.
- New task button next to Copy: opens the New task dialog with the question and the answer, in the current project when on a project page.
- French and Spanish "models answered" count reads correctly for 1.

Verified: Playwright on the sandbox, /api/ask faked (first call: two fails plus error; second: one answer). Desktop English and phone French: fail card lists both reasons, Ask again resends (one user bubble left), answer shows, New task opens the dialog prefilled. No page errors. Typecheck, lint, i18n tests pass.

Next: open the PR, merge #177 and this one when green, write the final report (night window over).
