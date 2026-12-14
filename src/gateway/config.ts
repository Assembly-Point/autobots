/**
 * The `gateway` section of config.json: autobots as the one AI endpoint other tools on this computer call.
 * Every value has a default; a value of the wrong type falls back to it.
 */
export interface GatewayConfig {
  enabled: boolean;
  /** Request headers are read as `x-<prefix>-app`, `-priority`, `-urgency`, `-local-only`. Add a prefix to accept another proxy's headers. */
  headerPrefixes: string[];
  /** Keep short text previews of requests and answers in memory (never on disk). */
  logPrompts: boolean;
  /** Requests kept in memory for the live view. */
  logSize: number;
  /** Tools you expect to call the gateway: shown on the map before their first call, and listed by the audit when never seen. */
  knownApps: string[];
  /** Tools whose requests never leave this computer. */
  localOnlyApps: string[];
  /** Local queue priority per tool (lower goes first). Others get 50. */
  priorities: Record<string, number>;
  /** Per upstream: `url` (base address), `model`, `editModel`, `imageModel`. */
  upstreams: Record<string, { url?: string; model?: string; editModel?: string; imageModel?: string }>;
  /** Extra keys file shaped like data/keys.json, read again when it changes. Keys saved in autobots win. */
  keysFile: string;
  /** Order tried by /ai/v1/chat/completions after the free ones: "local" and paid providers. */
  chatChain: string[];
  /** Free providers, best first. They stand in for the local model, and serve the model name "free". */
  freeChain: string[];
  imageChain: string[];
  editChain: string[];
  /** false = one attempt only. */
  fallback: boolean;
  /** Let free providers answer when the local model is off or its queue is full. */
  freeFallback: boolean;
  /** The automatic free fallback may send images too. */
  freeImages: boolean;
  /** A request needs this urgency (0 to 100) before a paid provider replaces the local model. */
  upgradeUrgency: number;
  /** How long a provider that had an outage is tried last, in seconds. */
  cooldownSeconds: number;
  timeoutSeconds: number;
  maxBodyMb: number;
  local: {
    /** Base address of the local model server, without /v1. Empty = the LM Studio provider's address. */
    url: string;
    maxConcurrent: number;
    minFreeRamMb: number;
    minFreeVramMb: number;
    maxWaitSeconds: number;
    /** Unload the model after this long without a request (0 = never). */
    idleUnloadSeconds: number;
    /** Use this model for every local request. */
    forceModel: string;
    contextLength: number;
    parallel: number;
    lmsPath: string;
    /** Load and unload models with the `lms` command (skipped when it is not installed). */
    manageModels: boolean;
    /** The local model accepts images. */
    vision: boolean;
    /** A waiting request gains one priority step per this many seconds, so low priority never starves (0 = off). */
    agingSeconds: number;
  };
  comfyui: { url: string; dir: string; workflow: string; autostart: boolean; startTimeoutSeconds: number; timeoutSeconds: number };
  estimator: {
    /** "auto" (a free provider first, then a paid one with a key), "off", or one provider id. */
    provider: string;
    /** Comma-separated models to try. Empty = a fast default. */
    model: string;
    ratePerHour: number;
    /** Send the first 300 characters of the request and answer (never for local requests). Off: token counts only. */
    sendText: boolean;
  };
  savings: { comparableModel: string; localWatts: number; usdPerKwh: number };
}

export function gatewayDefaults(): GatewayConfig {
  return {
    enabled: true,
    headerPrefixes: ['autobots'],
    logPrompts: true,
    logSize: 500,
    knownApps: [],
    localOnlyApps: [],
    priorities: {},
    upstreams: {},
    keysFile: '',
    chatChain: ['local', 'openai', 'anthropic', 'gemini', 'deepseek', 'xai'],
    freeChain: ['groq', 'cerebras', 'sambanova', 'openrouter', 'zai', 'nvidia', 'cloudflare', 'mistral'],
    imageChain: ['openai', 'xai', 'gemini'],
    editChain: ['comfyui', 'gemini', 'openrouter', 'openai'],
    fallback: true,
    freeFallback: true,
    freeImages: true,
    upgradeUrgency: 100,
    cooldownSeconds: 30,
    timeoutSeconds: 300,
    maxBodyMb: 64,
    local: { url: '', maxConcurrent: 2, minFreeRamMb: 4000, minFreeVramMb: 1500, maxWaitSeconds: 900, idleUnloadSeconds: 300, forceModel: '', contextLength: 8192, parallel: 1, lmsPath: '', manageModels: true, vision: true, agingSeconds: 60 },
    comfyui: { url: 'http://127.0.0.1:8188', dir: 'C:\\AI\\ComfyUI_windows_portable', workflow: '', autostart: true, startTimeoutSeconds: 120, timeoutSeconds: 900 },
    estimator: { provider: 'auto', model: '', ratePerHour: 40, sendText: false },
    savings: { comparableModel: 'gpt-5-mini', localWatts: 250, usdPerKwh: 0.1 },
  };
}

/** Objects whose keys are chosen by the user, so they are kept as written rather than matched to the defaults. */
const MAPS = new Set(['priorities', 'upstreams']);
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function merge<T>(base: T, over: unknown, key = ''): T {
  if (Array.isArray(base)) return (Array.isArray(over) ? over.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim()) : base) as T;
  if (isObject(base)) {
    if (!isObject(over)) return base;
    if (MAPS.has(key)) {
      const ok = key === 'priorities' ? (v: unknown) => typeof v === 'number' && Number.isFinite(v) : isObject;
      return Object.fromEntries(Object.entries(over).filter(([, v]) => ok(v))) as T;
    }
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, merge(v, over[k], k)])) as T;
  }
  if (typeof base === 'number') return (typeof over === 'number' && Number.isFinite(over) && over >= 0 ? over : base) as T;
  return (typeof over === typeof base ? over : base) as T;
}

export const parseGateway = (raw: unknown): GatewayConfig => merge(gatewayDefaults(), raw);
