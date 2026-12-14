import { setTimeout as sleep } from 'node:timers/promises';
import type { Resolved } from './providers/types.ts';

// Free image backends behind /ai/v1/images/generations, tried in this order before any paid provider. Each one takes
// the OpenAI-style request and answers with base64 images, so the caller sees one shape whoever made the picture.

const CLOUDFLARE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
const POLLINATIONS_MODEL = 'black-forest-labs/flux.1-schnell';
const HORDE_URL = 'https://aihorde.net/api/v2';
/** AI Horde's published key for callers without an account: lowest priority in the queue. */
const HORDE_ANONYMOUS = '0000000000';
const CALL_TIMEOUT_MS = 120_000;

export interface ImageRequest { prompt: string; n: number; size?: string }

export interface ImageOptions {
  /** AI Horde runs prompts on volunteers' computers, so it is opt-in (AUTOBOTS_AI_HORDE=1). */
  horde?: { url?: string; key?: string; pollMs?: number; timeoutMs?: number };
}

export interface FreeBackend {
  id: string;
  generate(req: ImageRequest, signal: AbortSignal): Promise<string[]>;
}

async function call(url: string, init: RequestInit, signal: AbortSignal): Promise<any> {
  const res = await fetch(url, { ...init, signal: AbortSignal.any([signal, AbortSignal.timeout(CALL_TIMEOUT_MS)]) });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).replace(/\s+/g, ' ').slice(0, 200)}`);
  return res.json();
}

const post = (url: string, headers: Record<string, string>, body: object, signal: AbortSignal) =>
  call(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }, signal);

function some(images: unknown[]): string[] {
  const found = images.filter((x): x is string => typeof x === 'string' && !!x);
  if (!found.length) throw new Error('the answer had no image');
  return found;
}

/** `n` separate calls, for backends that make one image at a time. */
const times = <T>(n: number, one: () => Promise<T>) => Promise.all(Array.from({ length: n }, one));

function cloudflare(p: Resolved): FreeBackend {
  // The registry holds the chat base (.../ai/v1); Workers AI makes images on the native .../ai/run/<model> route.
  const url = `${p.baseUrl.replace(/\/v1\/*$/, '')}/run/${CLOUDFLARE_MODEL}`;
  return {
    id: 'cloudflare',
    generate: async (req, signal) => some(await times(req.n, async () => {
      const out = await post(url, { authorization: `Bearer ${p.key}` }, { prompt: req.prompt.slice(0, 2048) }, signal);
      return out?.result?.image ?? out?.image;
    })),
  };
}

function pollinations(p: Resolved): FreeBackend {
  return {
    id: 'pollinations',
    generate: async (req, signal) => some(await times(req.n, async () => {
      const out = await post(`${p.baseUrl.replace(/\/+$/, '')}/images/generations`, { authorization: `Bearer ${p.key}` },
        { prompt: req.prompt, model: POLLINATIONS_MODEL, response_format: 'b64_json', ...(req.size ? { size: req.size } : {}) }, signal);
      return out?.data?.[0]?.b64_json;
    })),
  };
}

/** Horde sizes are multiples of 64, and anonymous callers are refused large ones. */
const hordeSide = (n: number) => Math.min(576, Math.max(64, Math.round((n || 512) / 64) * 64));

function aiHorde(o: NonNullable<ImageOptions['horde']>): FreeBackend {
  const base = o.url ?? HORDE_URL;
  const headers = { apikey: o.key || HORDE_ANONYMOUS, 'client-agent': 'autobots' };
  return {
    id: 'aihorde',
    async generate(req, signal) {
      const [w, h] = (req.size ?? '').split('x').map(Number);
      const job = await post(`${base}/generate/async`, headers, {
        prompt: req.prompt, nsfw: false, censor_nsfw: true, r2: false,
        params: { n: req.n, width: hordeSide(w!), height: hordeSide(h!), steps: 20 },
      }, signal);
      if (!job?.id) throw new Error('no job id');
      const deadline = Date.now() + (o.timeoutMs ?? 180_000);
      for (;;) {
        const state = await call(`${base}/generate/check/${job.id}`, { headers }, signal);
        if (state?.faulted || state?.is_possible === false) throw new Error('no worker can make this image');
        if (state?.done) break;
        if (Date.now() > deadline) throw new Error('timed out in the queue');
        await sleep(o.pollMs ?? 3000, undefined, { signal });
      }
      const done = await call(`${base}/generate/status/${job.id}`, { headers }, signal);
      // `img` is base64, or a download link when the worker stored the picture instead.
      return some(await Promise.all((done?.generations ?? []).map(async (g: { img?: string }) =>
        g.img?.startsWith('http') ? Buffer.from(await (await fetch(g.img, { signal })).arrayBuffer()).toString('base64') : g.img)));
    },
  };
}

/** The free backends that can be called right now: the keyed ones, then AI Horde when it was turned on. */
export function freeBackends(usable: Resolved[], options: ImageOptions): FreeBackend[] {
  const keyed = (id: string) => usable.find((p) => p.id === id && p.key);
  const cf = keyed('cloudflare');
  const po = keyed('pollinations');
  const horde = options.horde ?? (process.env.AUTOBOTS_AI_HORDE === '1' ? { key: process.env.AI_HORDE_API_KEY } : undefined);
  return [...(cf ? [cloudflare(cf)] : []), ...(po ? [pollinations(po)] : []), ...(horde ? [aiHorde(horde)] : [])];
}
