// @ts-check
// When the open view must be rebuilt: only when something it shows changed. The 5 s heartbeat and the background
// work (machine load, project scans, log lines) change the state constantly, and rebuilding a long list for that
// lost the reader's place and cost a full repaint every few seconds while nothing visible moved.

/** Fields only one view shows: left out of every other view's signature. */
const ONLY_IN = { activity: ['activity', 'ops', 'opsDone'] };

/**
 * A string that changes when the view `key` (its name, filters, project) would show something different.
 * @param {any} s the state
 * @param {string} key
 * @param {string} [name] the view's name; defaults to the whole key
 */
export function sigOf(s, key, name = key) {
  const { now, ...r } = s;
  for (const [only, fields] of Object.entries(ONLY_IN)) if (name !== only) for (const f of fields) delete r[f];
  // Machine load (CPU, memory, disk) changes every few seconds and only the Computers view shows it.
  const load = name === 'computers' ? {} : { machine: undefined };
  r.computer = { ...r.computer, tickAt: 0, scanAt: !!r.computer?.scanAt, ...load };
  r.computers = (r.computers || []).map((c) => ({ ...c, seenAt: 0, data: c.data && { ...c.data, tickAt: 0, ...load } }));
  // Each provider's rolling call buckets shift every few minutes; only the Providers page draws them.
  if (name !== 'providers' && r.providers) r.providers = r.providers.map((/** @type {any} */ p) => ({ ...p, stats: undefined }));
  if (r.subscriptions) r.subscriptions = { ...r.subscriptions, now: 0 }; // the server's clock, in every frame
  return key + JSON.stringify(r);
}
