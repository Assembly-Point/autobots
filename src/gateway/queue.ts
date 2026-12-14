import { existsSync } from 'node:fs';
import { freemem, homedir } from 'node:os';
import { join } from 'node:path';
import { run, which } from '../util.ts';
import type { GatewayConfig } from './config.ts';

/**
 * One queue for every tool that uses the local model. Requests go by priority, then arrival. Only one model is loaded at a
 * time: a request for another model waits for the running ones, then the old model is unloaded and the new one loaded.
 * Free memory is read again at each decision, and an idle model is unloaded.
 */
export interface Memory {
  ramFreeMb: number;
  /** null: no NVIDIA graphics card to read. */
  vramFreeMb: number | null;
}

/** 0 = wait; 1 = memory is tight (under twice the floor); otherwise the configured number. */
export function allowedConcurrency(m: Memory, c: GatewayConfig['local']): number {
  const levels: [number, number][] = [[m.ramFreeMb, c.minFreeRamMb]];
  if (m.vramFreeMb !== null) levels.push([m.vramFreeMb, c.minFreeVramMb]);
  if (levels.some(([free, floor]) => free < floor)) return 0;
  if (levels.some(([free, floor]) => free < 2 * floor)) return 1;
  return Math.max(1, c.maxConcurrent);
}

export type Exec = (cmd: string, args: string[], timeoutMs: number) => Promise<{ code: number | null; stdout: string; out: string }>;
const exec: Exec = (cmd, args, timeoutMs) => run(cmd, args, { timeoutMs });

/** Free memory, without ever waiting: nvidia-smi can take seconds while the card is busy, so the last reading is used. */
export function memoryReader(run_: Exec = exec, findSmi: () => string | null = () => which('nvidia-smi')): () => Memory {
  let vram: number | null = null;
  let readAt = 0;
  let busy = false;
  return () => {
    if (!busy && Date.now() - readAt > 2000) {
      const smi = findSmi();
      if (smi) {
        busy = true;
        void run_(smi, ['--query-gpu=memory.free', '--format=csv,noheader,nounits'], 5000)
          .then((r) => {
            const values = r.stdout.split('\n').map((l) => Number(l.trim())).filter((n) => Number.isFinite(n) && n > 0);
            vram = r.code === 0 && values.length ? Math.min(...values) : null;
          })
          .catch(() => (vram = null))
          .finally(() => {
            busy = false;
            readAt = Date.now();
          });
      }
    }
    return { ramFreeMb: Math.floor(freemem() / 1_048_576), vramFreeMb: vram };
  };
}

export interface LoadedModel {
  id: string;
  context?: number;
  sizeMb: number;
}

/** LM Studio's command-line tool, which loads and unloads models. */
export class Lms {
  private cfg: () => GatewayConfig['local'];
  private run: Exec;
  constructor(cfg: () => GatewayConfig['local'], run_: Exec = exec) {
    this.cfg = cfg;
    this.run = run_;
  }

  path(): string | null {
    const c = this.cfg();
    if (!c.manageModels) return null;
    if (c.lmsPath) return c.lmsPath;
    const home = join(homedir(), '.lmstudio', 'bin', process.platform === 'win32' ? 'lms.exe' : 'lms');
    return existsSync(home) ? home : which('lms');
  }

  private async checked(args: string[]) {
    const lms = this.path();
    if (!lms) return;
    const r = await this.run(lms, args, 300_000);
    if (r.code !== 0) throw new Error(`lms ${args.join(' ')} failed: ${r.out.trim().slice(0, 300)}`);
  }

  unloadAll = () => this.checked(['unload', '--all']);

  switch = async (old: string | null, model: string) => {
    if (old !== null) await this.unloadAll();
    // LM Studio runs 4 predictions per model by default, which multiplies the context cache in video memory; this queue already shares the model.
    const c = this.cfg();
    await this.checked(['load', model, '--gpu', 'max', '--context-length', String(c.contextLength), '--parallel', String(Math.max(1, c.parallel)), '-y']);
  };

  /** What is loaded, or null when that cannot be known (which differs from "nothing"). */
  async loaded(): Promise<LoadedModel[] | null> {
    const lms = this.path();
    if (!lms) return null;
    try {
      const r = await this.run(lms, ['ps', '--json'], 10_000);
      const data: unknown = JSON.parse(r.stdout.trim() || '[]');
      if (r.code !== 0 || !Array.isArray(data)) return null;
      return data.map((m) => ({ id: String(m.identifier || m.modelKey || '?'), context: m.contextLength, sizeMb: Math.round((m.sizeBytes || 0) / 1_048_576) }));
    } catch {
      return null;
    }
  }
}

export class QueueTimeout extends Error {}

interface Ticket {
  model: string;
  app: string;
  priority: number;
  seq: number;
  since: number;
  grant: () => void;
}

export interface QueueDeps {
  cfg: () => GatewayConfig['local'];
  switch: (old: string | null, model: string) => Promise<void>;
  unload: () => Promise<void>;
  memory: () => Memory;
  warn?: (msg: string) => void;
  now?: () => number;
}

export class Queue {
  private waiting: Ticket[] = [];
  private seq = 0;
  private switching = false;
  private lastActivity: number;
  private timer: ReturnType<typeof setInterval> | undefined;
  private d: QueueDeps;
  private now: () => number;
  activeModel: string | null = null;
  inFlight = 0;
  served = 0;

  constructor(deps: QueueDeps) {
    this.d = deps;
    this.now = deps.now ?? Date.now;
    this.lastActivity = this.now();
  }

  /** The order requests will be served in: priority (improved by waiting), then arrival. */
  private ordered(): Ticket[] {
    const aging = this.d.cfg().agingSeconds * 1000;
    const t = this.now();
    const rank = (x: Ticket) => x.priority - (aging ? Math.floor((t - x.since) / aging) : 0);
    return [...this.waiting].sort((a, b) => rank(a) - rank(b) || a.seq - b.seq);
  }

  /** Waits for a turn on `model`. The returned function gives the turn back and must be called once the answer is done. */
  acquire(model: string, priority: number, app = '?', signal?: AbortSignal): Promise<() => void> {
    this.timer ??= setInterval(() => void this.tick(), 3000);
    this.timer.unref?.();
    return new Promise((resolve, reject) => {
      let over = false;
      const ticket: Ticket = {
        model, app, priority, seq: ++this.seq, since: this.now(),
        grant: () => {
          over = true;
          clear();
          let released = false;
          resolve(() => {
            if (released) return;
            released = true;
            this.inFlight--;
            this.served++;
            this.lastActivity = this.now();
            this.kick();
          });
        },
      };
      const give = (e: Error) => {
        if (over) return;
        over = true;
        clear();
        this.waiting = this.waiting.filter((x) => x !== ticket);
        reject(e);
        this.kick();
      };
      const wait = this.d.cfg().maxWaitSeconds;
      const timeout = setTimeout(() => give(new QueueTimeout(`no free slot after ${wait} s (memory is low or another model is in use)`)), wait * 1000);
      const abort = () => give(new Error('the caller went away while waiting'));
      const clear = () => {
        clearTimeout(timeout);
        signal?.removeEventListener('abort', abort);
      };
      if (signal?.aborted) return abort();
      signal?.addEventListener('abort', abort);
      this.waiting.push(ticket);
      this.kick();
    });
  }

  /** Grants as many turns as allowed, in order. */
  private kick() {
    if (this.switching) return;
    for (;;) {
      const head = this.ordered()[0];
      if (!head) return;
      if (head.model !== this.activeModel) {
        if (this.inFlight > 0) return; // let the current model finish its requests first
        void this.change(head.model);
        return;
      }
      // With nothing running, waiting frees no memory (the model is already loaded), so one request always goes.
      const allowed = allowedConcurrency(this.d.memory(), this.d.cfg());
      if (this.inFlight >= (this.inFlight === 0 ? Math.max(1, allowed) : allowed)) return;
      this.waiting = this.waiting.filter((x) => x !== head);
      this.inFlight++;
      this.lastActivity = this.now();
      head.grant();
    }
  }

  private async change(model: string) {
    this.switching = true;
    try {
      await this.d.switch(this.activeModel, model);
    } catch (e) {
      // The request still goes: the local server may load the model on demand.
      this.d.warn?.(`could not switch the local model to ${model}: ${(e as Error).message}`);
    }
    this.activeModel = model;
    this.switching = false;
    this.kick();
  }

  /** Unloads the model now, only if nobody is using or waiting for it. For a program about to need the graphics card. */
  async unloadIdle(): Promise<{ unloaded: boolean; reason: string }> {
    if (!this.activeModel) return { unloaded: false, reason: 'no model is loaded' };
    if (this.inFlight || this.waiting.length || this.switching) return { unloaded: false, reason: 'the model is in use or requested' };
    this.switching = true;
    try {
      await this.d.unload();
      this.activeModel = null;
    } finally {
      this.switching = false;
      this.kick();
    }
    return { unloaded: true, reason: 'unloaded' };
  }

  /** Wakes waiting requests when memory frees up, and unloads an idle model. */
  async tick() {
    if (this.waiting.length) return this.kick();
    const idle = this.d.cfg().idleUnloadSeconds;
    if (idle > 0 && this.activeModel && !this.inFlight && !this.switching && this.now() - this.lastActivity > idle * 1000) {
      await this.unloadIdle().catch((e) => this.d.warn?.(`could not unload the idle model: ${(e as Error).message}`));
    }
  }

  status() {
    const memory = this.d.memory();
    return {
      activeModel: this.activeModel,
      inFlight: this.inFlight,
      switching: this.switching,
      waiting: this.ordered().map(({ app, model, priority, since }) => ({ app, model, priority, waitingMs: this.now() - since })),
      served: this.served,
      ...memory,
      allowed: allowedConcurrency(memory, this.d.cfg()),
    };
  }

  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
  }
}
