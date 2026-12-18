---
status: done
---
# No half-translated sentences in French (overnight iteration 99)

## Asked
Overnight loop: fresh audit from a French-speaking user's view (the product UI is Québec French first).

## Plan
- [x] Scan every page in French, desktop and phone, every details opened: text nodes, title, aria-label, placeholder with English words.
- [x] Root cause of mixed sentences: one-word patterns ("{0} project{1}", "{0} for {1}") were not "weak", so they swapped single words inside English sentences. Now weak too: a capture must look like a value.
- [x] tr(): a known sentence with "." added keeps its translation; a multi-line tooltip is translated line by line; a comma list of names counts as a value.
- [x] Text boxes: their aria-label and placeholder were never translated (TEXTAREA was skipped whole). Now attributes are, typed text is not.
- [x] Reliability chart said "1.75 hours": the step name keeps the largest unit that divides evenly ("105 minutes").
- [x] About 45 fr/es keys for server-built tips and labels; switch tooltips put the label on its own line.
- [x] Tests in test/i18n.test.ts.

## Decisions
- Starter task prompts (src/firstrun.ts) stay English: they are what gets sent to the AI, and translating only the card would mismatch the text box.
- Server error text from providers stays as the provider wrote it.

## Files touched
ui/lib/i18n.js, ui/lib/i18n/fr.js, ui/lib/i18n/es.js, ui/views/projects/facts.js, ui/views/projects/switches.js, ui/views/providers-overview.js, test/i18n.test.ts, CHANGELOG.md, .overnight/*

## Changelog line
French and Spanish: no half-translated sentences, about 45 more strings translated.

## Retro
- Duration: 45 min.
- Verified how: French scan before and after (mixed sentences gone; 91 flagged lines down to about 25, the rest are provider errors, task titles, and starter prompts). Screenshot of Projects in French. i18n tests 12 pass.
- Wasted time on: nothing.
- Faster next time: the scan script (tools/fr99/scan.mjs in the session) is quick to rerun.
- Perfect? no: Activity log lines built on the server ("new manual task in …", "watchdog: …") stay English. A native speaker should check the new French.
- Follow-up: in handoffs/OPEN.md.
