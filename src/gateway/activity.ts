import { EventEmitter } from 'node:events';
import type { Tokens, Pricing } from './pricing.ts';
import { localDay, type History } from './store.ts';

/**
 * Every request going through the gateway, while it runs and just after: kept in memory for the live view (with text
 * previews, if allowed), and its numbers written to the history when it ends. Emits "start", "run" and "done".
 */
export interface Entry {
  id: number;
  app: string;
  /** What the caller says it is, to help name a tool that sends no app header. */
  agent: string;
  provider: string;
  model: string;
  method: string;
  path: string;
  state: 'queued' | 'running' | 'done' | 'error' | 'cancelled';
  status: number | null;
  stream: boolean;
  priority: number | null;
  images: number;
  tReceived: number;
  tStarted: number | null;
  tDone: number | null;
  bytesIn: number;
  bytesOut: number;
  tokens: Tokens;
  /** The provider reported no token counts: these were estimated from the amount of text. */
  estimated: boolean;
  cost: number;
  priced: boolean;
  request: string;
  response: string;
  messages: [string, string][];
  errorKind: string;
  error: string;
}

export type Begin = Pick<Entry, 'app' | 'provider' | 'method' | 'path'> & Partial<Pick<Entry, 'agent' | 'model' | 'stream' | 'priority' | 'images' | 'bytesIn' | 'request' | 'messages'>> & { queued?: boolean };

export class Activity extends EventEmitter {
  private items: Entry[] = [];
  private seq = 0;
  private size: number;
  private pricing: Pricing;
  private history: History;
  /** Called once per finished request, with its history row id. */
  onDone?: (e: Entry, rowId: number) => void;
  readonly startedAt: number;
  private now: () => number;

  constructor(pricing: Pricing, history: History, size = 500, now: () => number = Date.now) {
    super();
    this.setMaxListeners(100);
    this.pricing = pricing;
    this.history = history;
    this.size = Math.max(10, size);
    this.now = now;
    this.startedAt = now();
  }

  begin({ queued, ...b }: Begin): Entry {
    const t = this.now();
    const e: Entry = {
      agent: '', model: '', stream: false, priority: null, images: 0, bytesIn: 0, request: '', messages: [], ...b,
      id: ++this.seq, state: queued ? 'queued' : 'running', status: null, tReceived: t, tStarted: queued ? null : t, tDone: null,
      bytesOut: 0, tokens: {}, estimated: false, cost: 0, priced: true, response: '', errorKind: '', error: '',
    };
    this.items.push(e);
    // Requests still running are never dropped from the live view, however many have finished since.
    if (this.items.length > this.size) {
      const i = this.items.findIndex((x) => x.tDone !== null);
      if (i >= 0) this.items.splice(i, 1);
    }
    this.emit('start', e);
    return e;
  }

  run(e: Entry) {
    if (e.tDone !== null) return;
    e.state = 'running';
    e.tStarted = this.now();
    this.emit('run', e);
  }

  finish(e: Entry, r: { status: number | null; state?: Entry['state']; error?: string; errorKind?: string }) {
    if (e.tDone !== null) return;
    e.tDone = this.now();
    e.tStarted ??= e.tDone;
    e.status = r.status;
    e.state = r.state ?? (r.status !== null && r.status < 400 ? 'done' : 'error');
    if (r.error !== undefined) e.error = r.error;
    if (r.errorKind !== undefined) e.errorKind = r.errorKind;
    const c = this.pricing.cost(e.provider, e.model, e.tokens);
    e.cost = c.usd;
    e.priced = c.priced;
    let row = 0;
    try {
      const cached = (e.tokens.cacheRead ?? 0) + (e.tokens.cacheWrite ?? 0);
      row = this.history.record({
        t: e.tDone, day: localDay(e.tDone), app: e.app, provider: e.provider, model: e.model, method: e.method, path: e.path, state: e.state, status: e.status,
        tokensIn: e.tokens.in === undefined ? null : e.tokens.in + cached, tokensOut: e.tokens.out ?? null, cost: e.cost, priced: e.priced,
        durationMs: e.tDone - e.tStarted, waitMs: e.tStarted - e.tReceived, errorKind: e.errorKind, images: e.images,
      });
    } catch {
      /* a full disk must never break a request */
    }
    this.emit('done', e);
    if (row) this.onDone?.(e, row);
  }

  /** The requests in memory, newest first. */
  recent(limit = 200): Entry[] {
    return this.items.slice(-limit).reverse();
  }

  inFlight(): Entry[] {
    return this.items.filter((e) => e.tDone === null);
  }

  /** Per tool: what is waiting and running now, and the calls of the last minute, by provider. */
  live(): Record<string, { queued: number; running: number; rpm: number; byProvider: Record<string, { inFlight: number; rpm: number }> }> {
    const since = this.now() - 60_000;
    const out: ReturnType<Activity['live']> = {};
    for (const e of this.items) {
      const going = e.tDone === null;
      if (!going && e.tReceived < since) continue;
      const a = (out[e.app] ??= { queued: 0, running: 0, rpm: 0, byProvider: {} });
      const p = (a.byProvider[e.provider] ??= { inFlight: 0, rpm: 0 });
      if (going) {
        p.inFlight++;
        a[e.state === 'queued' ? 'queued' : 'running']++;
      }
      if (e.tReceived >= since) {
        a.rpm++;
        p.rpm++;
      }
    }
    return out;
  }
}
