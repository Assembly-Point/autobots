/**
 * Install hints mix a command with advice ("brew install gh, then gh auth login", "npm i -g x   (or run setup.sh)").
 * A copy button must copy only what a terminal can run, so this splits a hint into commands and plain notes.
 */

// Hints that open with one of these words are advice to read, not a command to paste.
const PROSE = /^(install|see|run|download|use|open)\s/i;

/** @returns {{ cmd?: string, note?: string }[]} in reading order */
export function splitHint(text) {
  const parts = [];
  let main = String(text || '').trim();
  let tail = '';
  // A wide gap before "(" marks an aside written for the reader.
  const gap = main.search(/\s{2,}\(/);
  if (gap > 0) { tail = main.slice(gap).trim(); main = main.slice(0, gap).trim(); }
  for (const seg of main.split(/,\s*then\s+/i).map((s) => s.trim()).filter(Boolean)) {
    if (!PROSE.test(seg)) { parts.push({ cmd: seg }); continue; }
    // "..., or use nvm: nvm install --lts": the part after the last colon is a command, unless it is a URL.
    const colon = seg.lastIndexOf(': ');
    const after = colon > 0 ? seg.slice(colon + 2).trim() : '';
    if (after && !/^https?:/i.test(after) && !PROSE.test(after)) {
      parts.push({ note: seg.slice(0, colon + 1) }, { cmd: after });
    } else parts.push({ note: seg });
  }
  if (tail) parts.push({ note: tail });
  return parts;
}
