// @ts-check
// "While you were away": what finished or got stuck since you last had the dashboard in front of you, in this browser.
// The time is saved while the page is visible, so a tab left open overnight in the background still counts as away.

const KEY = 'ab-last-seen';
const GAP = 30 * 60_000; // shorter absences are not worth a summary
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
const save = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage full or blocked */ } };

/** When you were last here, if that was long enough ago to summarise; 0 otherwise. */
let since = 0;
let dismissed = false;
/** @type {() => void} */
let onBack = () => {};

function arrive() {
  const t = read();
  if (t && Date.now() - t > GAP) (since = t), (dismissed = false);
  save();
}

/** Start watching. `rerender` runs when you come back to a tab that was hidden long enough. */
export function watchAway(rerender) {
  onBack = rerender;
  arrive();
  setInterval(() => document.visibilityState === 'visible' && save(), 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') return save();
    const before = since;
    arrive();
    if (since !== before) onBack();
  });
}

export const dismissAway = () => { dismissed = true; };

/**
 * What changed since you were last here, or null when there is nothing to say.
 * @param {any[]} tasks @param {number} [at] override of the last-seen time (tests)
 */
export function awaySummary(tasks, at = since) {
  if (!at || dismissed) return null;
  const after = (t) => (t.updated || 0) > at;
  // A delivery whose merge failed did not land: it is its own count, not "delivered".
  const failedMerge = (t) => t.status === 'delivered' && !t.merged && /^Merge failed/.test(t.note || '');
  const delivered = tasks.filter((t) => t.status === 'delivered' && !failedMerge(t) && after(t)).length;
  const unmerged = tasks.filter((t) => failedMerge(t) && after(t)).length;
  const blocked = tasks.filter((t) => t.status === 'blocked' && after(t)).length;
  // Back in the queue after its engine failed: neither delivered nor blocked, so a night of failures used to read as a quiet one.
  const failing = tasks.filter((t) => { const a = t.status === 'queued' ? t.attempts?.at(-1) : null; return a?.outcome === 'engine-error' && (a.endedAt || 0) > at; }).length;
  if (!delivered && !blocked && !unmerged && !failing) return null;
  return { at, delivered, blocked, unmerged, failing };
}
