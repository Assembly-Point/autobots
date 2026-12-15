import { existsSync } from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import type { LocalLimits } from './providers/localgate.ts';
import { run, which } from './util.ts';

/**
 * Watches this computer and protects it from local model servers: when video or system memory stays near full it first
 * asks LM Studio to unload its models, then kills the heaviest model server. It also keeps to one small model loaded at a time.
 * Only the programs named in MODEL_SERVER are ever touched.
 */

export interface Proc {
  pid: number;
  name: string;
  memMb: number;
}
export type Exec = (cmd: string, args: string[], timeoutMs: number) => Promise<{ code: number | null; stdout: string }>;
const exec: Exec = (cmd, args, timeoutMs) => run(cmd, args, { timeoutMs });

/** Programs that serve a local model. Anything else is never killed, whatever it uses. */
export const MODEL_SERVER = /^(lm studio|llmster|lms|ollama|ollama app|ollama_llama_server|llama-server|llama-cli|llamafile|koboldcpp|bionic)(\.exe)?$/i;

export function parseProcesses(out: string, platform: NodeJS.Platform = process.platform): Proc[] {
  const procs: Proc[] = [];
  for (const line of out.split('\n')) {
    if (platform === 'win32') {
      // "Image Name","PID","Session Name","Session#","Mem Usage" with Mem Usage like "1,234,567 K"
      const m = /^"([^"]+)","(\d+)","[^"]*","[^"]*","([\d.,\s]+) K"/.exec(line.trim());
      if (m) procs.push({ name: m[1]!, pid: Number(m[2]), memMb: Math.round(Number(m[3]!.replace(/\D/g, '')) / 1024) });
    } else {
      const m = /^\s*(\d+)\s+(\d+)\s+(.+?)\s*$/.exec(line);
      if (m) procs.push({ pid: Number(m[1]), memMb: Math.round(Number(m[2]) / 1024), name: m[3]!.split('/').pop()! });
    }
  }
  return procs;
}

/** `nvidia-smi --query-compute-apps=pid,used_memory` rows: video memory per process (empty where the driver hides it). */
export function parseGpuApps(out: string): Map<number, number> {
  const m = new Map<number, number>();
  for (const line of out.split('\n')) {
    const [pid, mb] = line.split(',').map((s) => s.trim());
    if (/^\d+$/.test(pid ?? '')) m.set(Number(pid), Number.isFinite(Number(mb)) ? Number(mb) : 0);
  }
  return m;
}

/** The model server using the most video memory, then the most memory. null when none runs. */
export function pickVictim(procs: Proc[], gpu: Map<number, number>, extra: string[] = []): Proc | null {
  const more = new Set(extra.map((n) => n.toLowerCase()));
  const c = procs.filter((p) => MODEL_SERVER.test(p.name) || more.has(p.name.toLowerCase()));
  c.sort((a, b) => (gpu.get(b.pid) ?? 0) - (gpu.get(a.pid) ?? 0) || b.memMb - a.memMb);
  return c[0] ?? null;
}

export type Action = 'ok' | 'wait' | 'unload' | 'kill';
export interface GuardState {
  /** When the computer first went over a limit, in the current stretch. */
  since: number | null;
  unloaded: boolean;
  lastKill: number;
}
const UNLOAD_AFTER_MS = 5000;
const KILL_COOLDOWN_MS = 60_000;

/** What to do now. Over a limit: wait, ask politely after 5 s, kill after `killAfterSeconds`. A kill is followed by a rest. */
export function decide(over: boolean, s: GuardState, l: Pick<LocalLimits, 'killAfterSeconds'>, now: number): Action {
  if (!over) {
    s.since = null;
    s.unloaded = false;
    return 'ok';
  }
  s.since ??= now;
  if (now - s.lastKill < KILL_COOLDOWN_MS) return 'wait';
  const elapsed = now - s.since;
  if (elapsed >= l.killAfterSeconds * 1000) return 'kill';
  if (!s.unloaded && elapsed >= UNLOAD_AFTER_MS) return 'unload';
  return 'wait';
}

export interface Sample {
  ramPercent: number;
  vramPercent: number | null;
}
export function overReason(s: Sample, l: Pick<LocalLimits, 'ramKillPercent' | 'vramKillPercent'>): string {
  const r: string[] = [];
  if (s.vramPercent != null && s.vramPercent >= l.vramKillPercent) r.push(`video memory ${Math.round(s.vramPercent)}%`);
  if (s.ramPercent >= l.ramKillPercent) r.push(`memory ${Math.round(s.ramPercent)}%`);
  return r.join(', ');
}

export interface GuardDeps {
  limits: () => LocalLimits;
  /** Local calls running now: models are only switched while this is 0. */
  busy: () => number;
  log: (level: 'info' | 'warn', msg: string) => void;
  exec?: Exec;
  now?: () => number;
  platform?: NodeJS.Platform;
}

export class Guard {
  private readonly d: GuardDeps;
  private readonly exec: Exec;
  private readonly now: () => number;
  private readonly platform: NodeJS.Platform;
  private readonly state: GuardState = { since: null, unloaded: false, lastKill: 0 };
  private timer: ReturnType<typeof setInterval> | undefined;
  private ticking = false;
  private n = 0;
  /** Last sample and action, for the dashboard. */
  last: { at: number; sample: Sample; over: string; action: Action } | null = null;

  constructor(d: GuardDeps) {
    this.d = d;
    this.exec = d.exec ?? exec;
    this.now = d.now ?? Date.now;
    this.platform = d.platform ?? process.platform;
  }

  start(everyMs = 5000) {
    if (this.timer) return;
    this.timer = setInterval(() => void this.tick(), everyMs);
    this.timer.unref?.();
  }
  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  private lms(): string | null {
    const p = join(os.homedir(), '.lmstudio', 'bin', this.platform === 'win32' ? 'lms.exe' : 'lms');
    return existsSync(p) ? p : which('lms');
  }

  async sample(): Promise<Sample> {
    const ramPercent = ((os.totalmem() - os.freemem()) / os.totalmem()) * 100;
    const smi = which('nvidia-smi');
    let vramPercent: number | null = null;
    if (smi) {
      const r = await this.exec(smi, ['--query-gpu=memory.used,memory.total', '--format=csv,noheader,nounits'], 5000).catch(() => null);
      const pct = (r?.stdout ?? '').split('\n').map((l) => l.split(',').map((x) => Number(x.trim()))).filter(([u, t]) => Number.isFinite(u) && Number.isFinite(t) && t! > 0).map(([u, t]) => (u! / t!) * 100);
      if (pct.length) vramPercent = Math.max(...pct);
    }
    return { ramPercent, vramPercent };
  }

  async tick(): Promise<Action> {
    const l = this.d.limits();
    if (!l.guard || this.ticking) return 'ok';
    this.ticking = true;
    try {
      const s = await this.sample();
      const over = overReason(s, l);
      const action = decide(over !== '', this.state, l, this.now());
      this.last = { at: this.now(), sample: s, over, action };
      if (action === 'unload') await this.unloadAll(`${over}: unloading the local models`);
      else if (action === 'kill') await this.killHeaviest(over);
      else if (action === 'ok' && ++this.n % 3 === 0 && this.d.busy() === 0) await this.keepOneSmallModel(l);
      return action;
    } finally {
      this.ticking = false;
    }
  }

  private async unloadAll(why: string) {
    this.state.unloaded = true;
    const lms = this.lms();
    if (!lms) return;
    this.d.log('warn', `Guard: ${why}`);
    await this.exec(lms, ['unload', '--all'], 60_000).catch(() => null);
  }

  private async killHeaviest(over: string) {
    this.state.lastKill = this.now();
    const [ps, smi] = [this.platform === 'win32' ? ['tasklist', ['/FO', 'CSV', '/NH']] as const : ['ps', ['-eo', 'pid=,rss=,comm=']] as const, which('nvidia-smi')];
    const procs = parseProcesses((await this.exec(ps[0], [...ps[1]], 15_000).catch(() => ({ stdout: '' }))).stdout, this.platform);
    const gpu = smi ? parseGpuApps((await this.exec(smi, ['--query-compute-apps=pid,used_memory', '--format=csv,noheader,nounits'], 5000).catch(() => ({ stdout: '' }))).stdout) : new Map<number, number>();
    const v = pickVictim(procs, gpu, this.d.limits().killNames);
    if (!v) return this.d.log('warn', `Guard: ${over}, but no local model server is running to stop`);
    this.d.log('warn', `Guard: ${over} for ${this.d.limits().killAfterSeconds} s. Killed ${v.name} (pid ${v.pid}, ${gpu.get(v.pid) ?? 0} MB video, ${v.memMb} MB memory).`);
    await (this.platform === 'win32' ? this.exec('taskkill', ['/PID', String(v.pid), '/T', '/F'], 15_000) : this.exec('kill', ['-9', String(v.pid)], 5000)).catch(() => null);
  }

  /** LM Studio only: more than one model loaded, or one over the size cap, is unloaded. */
  private async keepOneSmallModel(l: LocalLimits) {
    const lms = this.lms();
    if (!lms) return;
    try {
      const r = await this.exec(lms, ['ps', '--json'], 10_000);
      const data: unknown = JSON.parse(r.stdout.trim() || '[]');
      if (r.code !== 0 || !Array.isArray(data)) return;
      const gb = (m: { sizeBytes?: number }) => (m.sizeBytes ?? 0) / 1_073_741_824;
      const big = data.filter((m) => gb(m) > l.maxModelGb);
      if (big.length) {
        this.d.log('warn', `Guard: unloading ${big.map((m) => m.identifier ?? m.modelKey).join(', ')} (over ${l.maxModelGb} GB)`);
        for (const m of big) await this.exec(lms, ['unload', String(m.identifier ?? m.modelKey)], 60_000);
      } else if (data.length > l.maxModels) {
        await this.unloadAll(`${data.length} models loaded at once (max ${l.maxModels})`);
      }
    } catch {
      /* lms not answering: leave it */
    }
  }
}
