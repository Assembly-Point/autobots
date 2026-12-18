// When an engine says "limit", is it the engine (a real usage cap: wait it out) or the task (its own output trips the
// limit detector, so it would loop forever)? A real cap stops every task on that engine, so a hit only counts against
// the task when the engine has done real work for something since the task's previous hit.

/** Counted hits in a row before the task is blocked instead of waiting again. */
export const LIMIT_HITS = 6;
/** A task still hitting a limit after this long is blocked anyway, whatever the engine did meanwhile. */
export const LIMIT_MAX_MS = 24 * 60 * 60_000;

export interface LimitTrack {
  limitHits?: number;
  /** When the current run of limit hits started. */
  limitSince?: number;
  /** When the last limit hit happened. */
  limitAt?: number;
}

/**
 * The task's counters after one more limit hit, and whether to stop waiting and block it.
 * @param engineWorkedAt last time this engine finished an attempt that was not a limit, if ever
 */
export function limitHit(t: LimitTrack, engineWorkedAt: number | undefined, now: number): Required<LimitTrack> & { block: boolean } {
  const counts = t.limitAt == null || (engineWorkedAt ?? 0) > t.limitAt;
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
