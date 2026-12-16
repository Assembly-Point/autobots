import type { MachineStats } from '../machine.ts';
import { ProviderError } from './types.ts';

/** How hard local models (Ollama, LM Studio, Bionic... on this computer) may push it. */
export interface LocalLimits {
  /** Local calls running at once, across every local provider together. */
  concurrency: number;
  /** Rest after a local call ends before the next starts, when the computer is fine. */
  gapMs: number;
  /** The same rest when the computer is getting busy. */
  busyGapMs: number;
  /** CPU use at which no new local call starts. */
  cpuPercent: number;
  /** Memory use at which no new local call starts. */
  memoryPercent: number;
  /** Longest a call waits for a quiet computer; after that it gives up on the local model, so the next provider is tried. */
  maxWaitMs: number;
  /** Let a call that is waiting for the local queue go to a free hosted provider instead. */
  spill: boolean;
  /** Watch this computer and stop local model servers that fill video or system memory (see src/guard.ts). */
  guard: boolean;
  /** Video memory use at which the guard acts. */
  vramKillPercent: number;
  /** System memory use at which the guard acts. */
  ramKillPercent: number;
  /** How long the computer may stay over a limit before the heaviest model server is killed. */
  killAfterSeconds: number;
  /** A loaded model bigger than this is unloaded. */
  maxModelGb: number;
  /** Models loaded at once. */
  maxModels: number;
  /** Extra program names the guard may kill, for a script that loads a model itself (for example `python.exe`). Empty by default. */
  killNames: string[];
}

export const DEFAULT_LOCAL: LocalLimits = { concurrency: 1, gapMs: 3000, busyGapMs: 15_000, cpuPercent: 50, memoryPercent: 75, maxWaitMs: 300_000, spill: true, guard: true, vramKillPercent: 92, ramKillPercent: 95, killAfterSeconds: 20, maxModelGb: 8, maxModels: 1, killNames: [] };

/** Reads the `localModels` block of the config file: bad values fall back to the defaults. */
export function readLocalLimits(raw: unknown): LocalLimits {
  const m = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const num = (v: unknown, d: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
  const d = DEFAULT_LOCAL;
  return {
    concurrency: Math.floor(num(m.concurrency, d.concurrency, 1, 8)),
    gapMs: num(m.gapSeconds, d.gapMs / 1000, 0, 600) * 1000,
    busyGapMs: num(m.busyGapSeconds, d.busyGapMs / 1000, 0, 600) * 1000,
    cpuPercent: num(m.cpuPercent, d.cpuPercent, 20, 100),
    memoryPercent: num(m.memoryPercent, d.memoryPercent, 20, 100),
    maxWaitMs: num(m.maxWaitMinutes, d.maxWaitMs / 60_000, 0, 240) * 60_000,
    spill: typeof m.spill === 'boolean' ? m.spill : d.spill,
    guard: typeof m.guard === 'boolean' ? m.guard : d.guard,
    vramKillPercent: num(m.vramKillPercent, d.vramKillPercent, 50, 100),
    ramKillPercent: num(m.ramKillPercent, d.ramKillPercent, 50, 100),
    killAfterSeconds: num(m.killAfterSeconds, d.killAfterSeconds, 5, 600),
    maxModelGb: num(m.maxModelGb, d.maxModelGb, 1, 200),
    maxModels: Math.floor(num(m.maxModels, d.maxModels, 1, 8)),
    killNames: Array.isArray(m.killNames) ? m.killNames.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim()) : d.killNames,
  };
}

/** True for a server on this computer (not one on the LAN, which has its own hardware). */
export function isLocalUrl(baseUrl: string): boolean {
  try {
    const h = new URL(baseUrl).hostname.toLowerCase();
    return h === 'localhost' || h.endsWith('.localhost') || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h === 'host.docker.internal';
  } catch {
    return false;
  }
}

export interface Load {
  level: 'ok' | 'busy' | 'overloaded';
  /** "CPU 93%, memory 95%": what is high. Empty when ok. */
  reason: string;
}

/** How loaded this computer is. No reading yet (or no CPU figure on the first one) counts as fine. */
export function loadOf(m: Pick<MachineStats, 'cpu' | 'memory'> | null, l: Pick<LocalLimits, 'cpuPercent' | 'memoryPercent'>): Load {
  if (!m) return { level: 'ok', reason: '' };
  const cpu = m.cpu.usagePercent;
  const mem = m.memory.totalBytes > 0 ? (m.memory.usedBytes / m.memory.totalBytes) * 100 : null;
  const over: string[] = [];
  const near: string[] = [];
  if (cpu != null) (cpu >= l.cpuPercent ? over : cpu >= l.cpuPercent - 15 ? near : []).push(`CPU ${Math.round(cpu)}%`);
  if (mem != null) (mem >= l.memoryPercent ? over : mem >= l.memoryPercent - 10 ? near : []).push(`memory ${Math.round(mem)}%`);
  if (over.length) return { level: 'overloaded', reason: over.join(', ') };
  if (near.length) return { level: 'busy', reason: near.join(', ') };
  return { level: 'ok', reason: '' };
}

export interface GateView {
  limit: number;
  inFlight: number;
  waiting: number;
  load: Load;
}

/**
 * One queue for every local model server. Local calls run one at a time (so the vision, coding and text models
 * are never loaded together), rest between calls, and wait while this computer is overloaded.
 */
export class LocalGate {
  limits: LocalLimits;
  private read: () => Pick<MachineStats, 'cpu' | 'memory'> | null;
  private readonly now: () => number;
  private inFlight = 0;
  private lastEnd = 0;
  private line: object[] = [];
  private bell: { p: Promise<void>; ring: () => void } = this.newBell();

  constructor(limits: LocalLimits = DEFAULT_LOCAL, read: () => Pick<MachineStats, 'cpu' | 'memory'> | null = () => null, now: () => number = Date.now) {
    this.limits = limits;
    this.read = read;
    this.now = now;
  }

  private newBell() {
    let ring!: () => void;
    const p = new Promise<void>((r) => (ring = r));
    return { p, ring };
  }
  private notify() {
    const b = this.bell;
    this.bell = this.newBell();
    b.ring();
  }

  /** Applies new limits and, when given, a new place to read the load from. */
  configure(limits: LocalLimits, read?: () => Pick<MachineStats, 'cpu' | 'memory'> | null) {
    this.limits = limits;
    if (read) this.read = read;
    this.notify();
  }

  view(): GateView {
    return { limit: this.limits.concurrency, inFlight: this.inFlight, waiting: this.line.length, load: loadOf(this.read(), this.limits) };
  }

  /** Whether a call asking now would have to wait. */
  wouldWait(): boolean {
    return this.inFlight >= this.limits.concurrency || this.line.length > 0 || this.why() !== '';
  }

  /** Why a call cannot start yet ('' when it can). */
  private why(): string {
    const load = loadOf(this.read(), this.limits);
    if (load.level === 'overloaded') return `this computer is under heavy load (${load.reason})`;
    const gap = load.level === 'ok' ? this.limits.gapMs : this.limits.busyGapMs;
    if (this.inFlight === 0 && this.lastEnd && this.now() - this.lastEnd < gap) return 'giving this computer a short rest';
    return '';
  }

  private sleep(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const t = setTimeout(done, ms);
      const bell = this.bell.p;
      void bell.then(done);
      signal.addEventListener('abort', done, { once: true });
      function done() {
        clearTimeout(t);
        signal.removeEventListener('abort', done);
        resolve();
      }
    });
  }

  /**
   * Waits for a turn: first in line, a free slot, a rested and not overloaded computer. `onWait` hears why, each time the
   * reason changes. Call the returned function when the call ends. Throws ProviderError('aborted') when `signal` fires,
   * and ProviderError('timeout') when the computer stays overloaded for `maxWaitMs`: a busy computer is never pushed further.
   */
  async acquire(provider: string, signal: AbortSignal, onWait: (why: string) => void = () => {}): Promise<() => void> {
    const me = {};
    this.line.push(me);
    const t0 = this.now();
    let said = '';
    try {
      for (;;) {
        if (signal.aborted) throw new ProviderError('aborted', provider, said ? `aborted, not started: ${said}` : 'aborted');
        let why = this.line[0] !== me ? 'other local models are queued first' : this.inFlight >= this.limits.concurrency ? 'another local model is running' : this.why();
        if (!why) break;
        if (why.startsWith('this computer') && this.now() - t0 >= this.limits.maxWaitMs) throw new ProviderError('timeout', provider, `not started: ${why}`);
        if (why !== said) onWait((said = why));
        await this.sleep(why.startsWith('this computer') ? 2000 : 500, signal);
      }
    } catch (e) {
      this.line.splice(this.line.indexOf(me), 1);
      this.notify();
      throw e;
    }
    this.line.shift();
    this.inFlight++;
    let given = false;
    return () => {
      if (given) return;
      given = true;
      this.inFlight--;
      this.lastEnd = this.now();
      this.notify();
    };
  }
}
