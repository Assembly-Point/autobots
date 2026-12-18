// When an engine says "limit", is it the engine (a real usage cap: wait it out) or the task (its own output trips the
// limit detector, so it would loop forever)?
// - A real cap stops every task on the engine, and a capped CLI refuses within seconds.
// - A task whose output trips the detector has really run first, for minutes.
// So a hit only counts against the task when the attempt ran for a while, or when the engine has done real work for
// something else since the task's previous hit. Uncounted hits never block: a weekly cap is waited out, however long.

/** Counted hits in a row before the task is blocked instead of waiting again. */
export const LIMIT_HITS = 6;
/** An attempt that ran this long before reporting a limit did real work: the limit may come from its own output. */
export const LIMIT_RAN_MS = 2 * 60_000;
/** Last resort: a task still hitting limits after this long is blocked, longer than any weekly cap. */
export const LIMIT_MAX_MS = 8 * 24 * 60 * 60_000;

export interface LimitTrack {
  limitHits?: number;
  /** When the current run of limit hits started. */
  limitSince?: number;
  /** When the last limit hit happened. */
  limitAt?: number;
}

/**
 * The task's counters after one more limit hit, and whether to stop waiting and block it.
 * @param engineWorkedAt last time this engine finished a real attempt that was not a limit, if ever
 * @param ranMs how long the attempt ran before it reported the limit
 */
export function limitHit(t: LimitTrack, engineWorkedAt: number | undefined, now: number, ranMs = 0): Required<LimitTrack> & { block: boolean } {
  const counts = t.limitAt == null || ranMs >= LIMIT_RAN_MS || (engineWorkedAt ?? 0) > t.limitAt;
  const limitHits = (t.limitHits ?? 0) + (counts ? 1 : 0);
  const limitSince = t.limitSince ?? now;
  return { limitHits, limitSince, limitAt: now, block: limitHits > LIMIT_HITS || now - limitSince > LIMIT_MAX_MS };
}

/** Forget the run of limit hits: the task finished an attempt some other way, or a person moved or retried it. */
export function clearLimit(t: LimitTrack): void {
  delete t.limitHits;
  delete t.limitSince;
  delete t.limitAt;
}
