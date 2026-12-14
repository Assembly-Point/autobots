import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Spending limits of the gateway: a budget per calling tool, and the credit left at each paid provider.

function readJson(file: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(readFileSync(file, 'utf8'));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
function writeJson(file: string, data: unknown) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 2) + '\n');
  renameSync(`${file}.tmp`, file);
}
const amount = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined);

export const WARN_RATIO = 0.8;

export interface Budget {
  monthlyUsd?: number;
  dailyUsd?: number;
  /** Refuse the tool's paid requests once a limit is reached (otherwise it is only a warning). */
  block?: boolean;
}
export interface BudgetStatus extends Budget {
  state: 'none' | 'ok' | 'warn' | 'over';
  spentDay: number;
  spentMonth: number;
  /** The highest share of a limit used, 1 = reached. */
  ratio: number;
  /** The limits come from the "*" default. */
  inherited: boolean;
}

/** data/gateway-budgets.json: {"my-tool": {"monthlyUsd": 20, "dailyUsd": 2, "block": true}, "*": {"monthlyUsd": 50}} */
export class Budgets {
  private file: string;
  private data: Record<string, Budget> = {};
  constructor(file: string) {
    this.file = file;
    for (const [app, v] of Object.entries(readJson(file))) {
      const b = clean(v as Record<string, unknown>);
      if (b) this.data[app] = b;
    }
  }

  all(): Record<string, Budget> {
    return structuredClone(this.data);
  }

  /** Set or (with no limit) remove a tool's budget. */
  set(app: string, b: Record<string, unknown>) {
    const v = clean(b);
    if (v) this.data[app] = v;
    else delete this.data[app];
    writeJson(this.file, this.data);
  }

  status(app: string, spentDay: number, spentMonth: number): BudgetStatus {
    const own = Object.hasOwn(this.data, app) ? this.data[app] : undefined;
    const b = own ?? this.data['*'] ?? {};
    const ratios = [b.monthlyUsd ? spentMonth / b.monthlyUsd : null, b.dailyUsd ? spentDay / b.dailyUsd : null].filter((x): x is number => x !== null);
    const ratio = ratios.length ? Math.max(...ratios) : 0;
    return { ...b, state: !ratios.length ? 'none' : ratio >= 1 ? 'over' : ratio >= WARN_RATIO ? 'warn' : 'ok', spentDay, spentMonth, ratio: Math.round(ratio * 1000) / 1000, inherited: !own && !!this.data['*'] };
  }
}

function clean(v: Record<string, unknown> | null | undefined): Budget | null {
  const monthlyUsd = amount(v?.monthlyUsd);
  const dailyUsd = amount(v?.dailyUsd);
  if (monthlyUsd === undefined && dailyUsd === undefined) return null;
  return { ...(monthlyUsd === undefined ? {} : { monthlyUsd }), ...(dailyUsd === undefined ? {} : { dailyUsd }), ...(v?.block === true ? { block: true } : {}) };
}

export interface Credit {
  /** What was left at `asOf`, in USD. */
  balanceUsd?: number;
  asOf?: number;
  warnUsd?: number;
  /** When the provider last refused a request for lack of credit. */
  exhaustedAt?: number;
}
export interface CreditStatus extends Credit {
  state: 'none' | 'ok' | 'low' | 'empty';
  spentUsd: number;
  remainingUsd: number | null;
}

export const DEFAULT_WARN_USD = 5;

/**
 * data/gateway-credits.json. Providers do not tell an ordinary key what credit is left, so it is estimated: the balance
 * you enter, less what the gateway measured since. A "no credit" refusal wins over the estimate.
 */
export class Credits {
  private file: string;
  private data: Record<string, Credit>;
  private now: () => number;
  constructor(file: string, now: () => number = Date.now) {
    this.file = file;
    this.now = now;
    this.data = readJson(file) as Record<string, Credit>;
  }

  get(provider: string): Credit {
    return Object.hasOwn(this.data, provider) ? this.data[provider]! : {};
  }
  providers(): string[] {
    return Object.keys(this.data);
  }

  /** The balance left right now (after a top-up); null removes it. Either way an old "no credit" mark is cleared. */
  set(provider: string, balanceUsd: number | null, warnUsd?: number) {
    if (balanceUsd === null) delete this.data[provider];
    else this.data[provider] = { balanceUsd, asOf: this.now(), warnUsd: warnUsd ?? DEFAULT_WARN_USD };
    writeJson(this.file, this.data);
  }

  exhausted(provider: string) {
    const c = (this.data[provider] ??= {});
    if (c.exhaustedAt) return;
    c.exhaustedAt = this.now();
    writeJson(this.file, this.data);
  }

  /** A request succeeded, so there is credit again. */
  restored(provider: string) {
    const c = this.get(provider);
    if (!c.exhaustedAt) return;
    delete c.exhaustedAt;
    if (c.balanceUsd === undefined) delete this.data[provider];
    writeJson(this.file, this.data);
  }

  status(provider: string, spentSince: (after: number) => number): CreditStatus {
    const c = this.get(provider);
    const spentUsd = c.asOf ? spentSince(c.asOf) : 0;
    const remainingUsd = c.balanceUsd === undefined ? null : Math.round((c.balanceUsd - spentUsd) * 1e4) / 1e4;
    const state = c.exhaustedAt || (remainingUsd !== null && remainingUsd <= 0) ? 'empty' : remainingUsd === null ? 'none' : remainingUsd <= (c.warnUsd ?? DEFAULT_WARN_USD) ? 'low' : 'ok';
    return { ...c, state, spentUsd, remainingUsd };
  }
}
