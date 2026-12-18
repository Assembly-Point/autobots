// Server-sent event frames to open dashboards, without letting a stalled one grow the server's memory.

/** Past this much unsent data a client is not reading (a frozen tab, a sleeping laptop on the other end). */
export const STALLED_BYTES = 4 * 1024 * 1024;

type Sink = { writableLength: number; write(chunk: string): unknown };

/**
 * Writes a full-state frame unless the client is already this far behind. Every state frame carries the whole
 * state, so a skipped one loses nothing: the client catches up with the next frame once it drains.
 */
export function sendState(c: Sink, frame: string): boolean {
  if (c.writableLength > STALLED_BYTES) return false;
  c.write(frame);
  return true;
}
