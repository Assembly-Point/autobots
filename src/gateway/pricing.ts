import { readFileSync, statSync } from 'node:fs';

/**
 * List prices in USD per million tokens, matched by the longest model prefix. Prices change: `data/pricing.json`
 * (`{"gpt-4o": [2.5, 10], "my-model": {"in": 1, "out": 3, "cacheRead": 0.1}}`) wins over this table and is read again
 * when it changes. A model that is not here is reported as unpriced; no price is ever made up.
 */
export interface Price {
  in: number;
  out: number;
  /** Price of a million cached input tokens read. Default: a tenth of `in`. */
  cacheRead?: number;
}

const p = (i: number, o: number, cacheRead?: number): Price => ({ in: i, out: o, ...(cacheRead === undefined ? {} : { cacheRead }) });

export const PRICES: Record<string, Record<string, Price>> = {
  openai: {
    'gpt-5-nano': p(0.05, 0.4), 'gpt-5-mini': p(0.25, 2), 'gpt-5': p(1.25, 10),
    'gpt-4.1-nano': p(0.1, 0.4), 'gpt-4.1-mini': p(0.4, 1.6), 'gpt-4.1': p(2, 8),
    'gpt-4o-mini': p(0.15, 0.6), 'gpt-4o': p(2.5, 10),
    'o4-mini': p(1.1, 4.4), 'o3-mini': p(1.1, 4.4), 'o3': p(2, 8), 'o1-mini': p(1.1, 4.4), 'o1': p(15, 60),
    'text-embedding-3-small': p(0.02, 0), 'text-embedding-3-large': p(0.13, 0), 'text-embedding-ada': p(0.1, 0),
  },
  gemini: {
    'gemini-2.5-flash-lite': p(0.1, 0.4), 'gemini-2.5-flash': p(0.3, 2.5), 'gemini-2.5-pro': p(1.25, 10),
    'gemini-2.0-flash-lite': p(0.075, 0.3), 'gemini-2.0-flash': p(0.1, 0.4),
    'gemini-1.5-flash': p(0.075, 0.3), 'gemini-1.5-pro': p(1.25, 5),
    'gemini-embedding': p(0.15, 0), 'text-embedding': p(0.15, 0),
  },
  anthropic: {
    'claude-fable-5-2': p(8, 40, 0.2), 'claude-mythos-5-2': p(8, 40, 0.2), 'claude-fable-5': p(10, 50), 'claude-mythos-5': p(10, 50),
    'claude-opus-5-5': p(4, 20, 0.2), 'claude-opus-5': p(5, 25), 'claude-opus-4-8': p(5, 25), 'claude-opus-4-7': p(5, 25),
    'claude-opus-4-6': p(5, 25), 'claude-opus-4-5': p(5, 25), 'claude-opus-4': p(15, 75), 'claude-3-opus': p(15, 75),
    'claude-sonnet-5-5': p(2, 10, 0.1), 'claude-sonnet-5': p(2, 10), 'claude-sonnet-4': p(3, 15),
    'claude-haiku-5-5': p(0.1, 0.5), 'claude-haiku-4-5': p(1, 5), 'claude-3-5-haiku': p(0.8, 4), 'claude-3-haiku': p(0.25, 1.25),
  },
  deepseek: { 'deepseek-chat': p(0.27, 1.1), 'deepseek-reasoner': p(0.55, 2.19) },
  xai: { 'grok-3-mini': p(0.3, 0.5), 'grok-3': p(3, 15), 'grok-4': p(3, 15) },
};

export interface Tokens {
  in?: number | undefined;
  out?: number | undefined;
  /** Input tokens served from a cache that are not already counted in `in`. */
  cacheRead?: number | undefined;
  /** Input tokens written to a cache that are not already counted in `in` (charged at 1.25 times `in`). */
  cacheWrite?: number | undefined;
}

export class Pricing {
  private overrides: Record<string, Price> = {};
  private stamp = -1;
  private file: string;
  /** Providers whose use costs nothing unless data/pricing.json names the model. */
  private free: () => Set<string>;
  constructor(file: string, free: () => Set<string> = () => new Set()) {
    this.file = file;
    this.free = free;
  }

  private read() {
    let stamp = 0;
    try {
      stamp = statSync(this.file).mtimeMs;
    } catch {
      /* no overrides file */
    }
    if (stamp === this.stamp) return;
    this.stamp = stamp;
    this.overrides = {};
    if (!stamp) return;
    try {
      const raw: unknown = JSON.parse(readFileSync(this.file, 'utf8'));
      for (const [model, v] of Object.entries((raw ?? {}) as Record<string, unknown>)) {
        const o = v as { in?: unknown; out?: unknown; cacheRead?: unknown };
        const [i, out] = Array.isArray(v) ? v : [o?.in, o?.out];
        if (typeof i !== 'number' || typeof out !== 'number') continue;
        this.overrides[model.toLowerCase()] = p(i, out, typeof o.cacheRead === 'number' ? o.cacheRead : undefined);
      }
    } catch {
      /* an unreadable file means no overrides */
    }
  }

  /** The price of a model at a provider, or null when unknown. Local and free providers cost nothing. */
  price(provider: string, model: string): Price | null {
    if (provider === 'local' || provider === 'comfyui') return p(0, 0);
    this.read();
    const m = model.toLowerCase().replace(/^models\//, '');
    const longest = (t: Record<string, Price>) => Object.keys(t).filter((k) => m.startsWith(k)).sort((a, b) => b.length - a.length)[0];
    const o = longest(this.overrides);
    if (o) return this.overrides[o]!;
    if (this.free().has(provider)) return p(0, 0);
    const table = PRICES[provider] ?? {};
    const k = longest(table);
    return k ? table[k]! : null;
  }

  /** Estimated cost in USD; `priced` is false when tokens were used on a model with no known price. */
  cost(provider: string, model: string, t: Tokens): { usd: number; priced: boolean } {
    const price = this.price(provider, model);
    if (!price) return { usd: 0, priced: !(t.in || t.out) };
    const cached = (t.cacheRead ?? 0) * (price.cacheRead ?? price.in / 10) + (t.cacheWrite ?? 0) * price.in * 1.25;
    const usd = ((t.in ?? 0) * price.in + (t.out ?? 0) * price.out + cached) / 1_000_000;
    return { usd: Math.round(usd * 1e8) / 1e8, priced: true };
  }
}
