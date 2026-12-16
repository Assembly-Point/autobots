import { Lms, type Exec } from '../gateway/queue.ts';
import { run } from '../util.ts';
import type { LocalLimits } from './localgate.ts';

/**
 * Autobots is the only program that starts LM Studio or loads a model: the tools on this computer call autobots and never
 * `lms` or port 1234. Before a local call this starts the server if it is down and loads the wanted model, alone.
 */

const exec: Exec = (cmd, args, timeoutMs) => run(cmd, args, { timeoutMs });

const lmsFor = (deps: EnsureDeps) => new Lms(() => ({ manageModels: true, lmsPath: deps.lmsPath ?? '', contextLength: 8192, parallel: 1 }) as ReturnType<ConstructorParameters<typeof Lms>[0]>, deps.exec ?? exec);

export const isLmStudio = (baseUrl: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]):1234(\/|$)/i.test(baseUrl);

export interface EnsureDeps {
  exec?: Exec;
  fetch?: typeof fetch;
  lmsPath?: string;
}

/** Throws when the model is over the size cap; any other trouble is left for the chat call itself to report. */
export async function ensureLmStudio(baseUrl: string, model: string, limits: Pick<LocalLimits, 'maxModelGb'>, deps: EnsureDeps = {}): Promise<void> {
  if (!isLmStudio(baseUrl)) return;
  const run_ = deps.exec ?? exec;
  const lms = lmsFor(deps);
  const path = lms.path();
  if (!path) return;
  const up = await (deps.fetch ?? fetch)(`${baseUrl.replace(/\/+$/, '')}/models`, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
  if (!up) await run_(path, ['server', 'start'], 30_000).catch(() => null);
  const loaded = await lms.loaded();
  if (!loaded || loaded.some((m) => m.id === model)) return;
  const size = await sizeGb(run_, path, model);
  if (size === null) return; // not an installed model's name: the server answers for itself
  if (size > limits.maxModelGb) throw new Error(`${model} is ${size.toFixed(1)} GB; the limit for a local model is ${limits.maxModelGb} GB`);
  await lms.switch(loaded.length ? loaded[0]!.id : null, model).catch(() => null);
}

async function sizeGb(run_: Exec, path: string, model: string): Promise<number | null> {
  try {
    const data: unknown = JSON.parse((await run_(path, ['ls', '--json'], 15_000)).stdout);
    const hit = Array.isArray(data) ? data.find((m) => m?.modelKey === model) : undefined;
    return typeof hit?.sizeBytes === 'number' ? hit.sizeBytes / 1_073_741_824 : null;
  } catch {
    return null;
  }
}

/** What is loaded and what is installed, for callers that used to ask `lms` themselves. */
export async function localModels(deps: EnsureDeps = {}) {
  const run_ = deps.exec ?? exec;
  const lms = lmsFor(deps);
  const path = lms.path();
  const installed: { id: string; type: string; sizeGb: number }[] = [];
  if (path) {
    try {
      const data: unknown = JSON.parse((await run_(path, ['ls', '--json'], 15_000)).stdout);
      if (Array.isArray(data)) for (const m of data) installed.push({ id: String(m.modelKey), type: String(m.type ?? ''), sizeGb: Math.round(((m.sizeBytes ?? 0) / 1_073_741_824) * 10) / 10 });
    } catch {
      /* lms not answering: nothing to list */
    }
  }
  return { loaded: (await lms.loaded()) ?? [], installed };
}

export const unloadLmStudio = (deps: EnsureDeps = {}) => lmsFor(deps).unloadAll();

/** Embeddings stay on this computer: the server is started if needed and loads the (tiny) embedding model itself. */
export async function localEmbeddings(body: Record<string, unknown>, deps: EnsureDeps = {}): Promise<Response> {
  const base = 'http://127.0.0.1:1234/v1';
  const get = deps.fetch ?? fetch;
  const path = lmsFor(deps).path();
  const up = await get(`${base}/models`, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
  if (!up && path) await (deps.exec ?? exec)(path, ['server', 'start'], 30_000).catch(() => null);
  const model = String(body.model ?? '').replace(/^lmstudio\//, '');
  return get(`${base}/embeddings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, model }), signal: AbortSignal.timeout(120_000) });
}
