import type { Tokens } from './pricing.ts';

// What the gateway reads out of the requests and answers it relays: token counts, error kinds and short previews.

export type ErrorKind = 'quota' | 'rate_limit' | 'auth' | 'model' | 'context' | 'overloaded' | 'bad_request' | 'server' | 'unreachable' | 'unknown';

const QUOTA = /insufficient_quota|credit_balance|no credits|credit balance|billing|exceeded your current quota|out of credits/i;
const AUTH = /invalid_api_key|api_key_invalid|incorrect api key|invalid x-api-key|authentication|unauthenticated|permission_denied/i;
const NO_MODEL = /model_not_found|does not exist|not_found_error|is not found|unknown model/i;
const CONTEXT = /context_length|maximum context|too many tokens|prompt is too long|context[\s_-]*(size|window)/i;

/** The kind of an error a provider answered with, and its own message without the JSON around it. */
export function classifyError(status: number, raw: string): { kind: ErrorKind; message: string } {
  let message = raw.replace(/\s+/g, ' ').trim();
  let text = raw;
  try {
    let data: unknown = JSON.parse(raw);
    if (Array.isArray(data)) data = data[0];
    const o = data as { error?: unknown };
    const e = (o?.error ?? o) as { message?: unknown; type?: unknown; code?: unknown; status?: unknown } | string;
    if (typeof e === 'string') message = text = e;
    else if (e && typeof e === 'object') {
      if (typeof e.message === 'string') message = e.message;
      text = [e.type, e.code, e.status, message].join(' ');
    }
  } catch {
    /* not JSON: the text itself is the message */
  }
  const low = text.toLowerCase();
  const kind: ErrorKind =
    status === 402 || QUOTA.test(text) ? 'quota'
    : status === 429 || low.includes('rate_limit') || low.includes('resource_exhausted') ? 'rate_limit'
    : status === 401 || status === 403 || AUTH.test(text) ? 'auth'
    : status === 413 || CONTEXT.test(text) ? 'context'
    : status === 404 || NO_MODEL.test(text) ? 'model'
    : status === 503 || status === 529 || low.includes('overloaded') ? 'overloaded'
    : status >= 500 ? 'server'
    : status >= 400 ? 'bad_request'
    : 'unknown';
  return { kind, message: message.slice(0, 600) };
}

const last = (s: string, re: RegExp): number | undefined => {
  let v: number | undefined;
  for (const m of s.matchAll(re)) v = Number(m[1]);
  return v;
};

/**
 * Token counts from the start and end of a response (JSON or an event stream), in any of the three wire formats.
 * Streams report input tokens early (Anthropic) or in the last frame, so both ends are read.
 */
export function readTokens(head: string, tail: string): Tokens {
  const IN = /"(?:prompt_tokens|promptTokenCount|input_tokens)"\s*:\s*(\d+)/g;
  const OUT = /"(?:completion_tokens|candidatesTokenCount|output_tokens)"\s*:\s*(\d+)/g;
  const find = (re: RegExp) => last(tail, re) ?? last(head, re);
  const out = find(OUT);
  const thought = find(/"thoughtsTokenCount"\s*:\s*(\d+)/g); // Gemini bills thinking as output but counts it apart
  // Anthropic leaves cached tokens out of input_tokens; they are priced on their own.
  const cacheRead = find(/"cache_read_input_tokens"\s*:\s*(\d+)/g);
  const cacheWrite = find(/"cache_creation_input_tokens"\s*:\s*(\d+)/g);
  return {
    in: find(IN),
    out: out === undefined && thought === undefined ? undefined : (out ?? 0) + (thought ?? 0),
    ...(cacheRead ? { cacheRead } : {}),
    ...(cacheWrite ? { cacheWrite } : {}),
  };
}

export const PREVIEW_CHARS = 1500;

/** Spaces collapsed, line breaks kept (at most one blank line), cut to `limit`. */
export function tidy(text: unknown, limit = PREVIEW_CHARS): string {
  const out: string[] = [];
  for (const raw of String(text ?? '').slice(0, limit * 4).split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (line || out.at(-1)) out.push(line);
  }
  return out.join('\n').trim().slice(0, limit);
}

/** Readable text of an OpenAI, Anthropic or Gemini content value; images become "[image]". */
export function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return '';
  return value
    .map((part) => {
      if (typeof part === 'string') return part;
      const o = (part ?? {}) as Record<string, unknown>;
      if (o.type === 'image_url' || o.type === 'input_image' || o.type === 'image' || o.inlineData || o.inline_data) return '[image]';
      if (typeof o.text === 'string') return o.text;
      return o.parts ? textOf(o.parts) : '';
    })
    .filter(Boolean)
    .join(' ');
}

type Message = { role?: unknown; content?: unknown; parts?: unknown };
const messagesOf = (b: Record<string, unknown>): Message[] => {
  const m = b.messages ?? b.contents ?? (Array.isArray(b.input) ? b.input : undefined);
  return Array.isArray(m) ? (m.filter((x) => x && typeof x === 'object') as Message[]) : [];
};

/** How many images a request carries. */
export function countImages(body: Record<string, unknown>): number {
  let n = 0;
  for (const m of messagesOf(body)) {
    const c = m.content ?? m.parts;
    if (Array.isArray(c)) n += c.filter((p) => ['image_url', 'input_image', 'image'].includes((p as { type?: string })?.type ?? '') || (p as { inlineData?: unknown })?.inlineData).length;
  }
  return n;
}

/** A preview of the last thing the user said, and the last few messages as [role, text] pairs. */
export function describeRequest(body: Record<string, unknown>): { preview: string; messages: [string, string][] } {
  const list = messagesOf(body);
  const lastUser = [...list].reverse().find((m) => (m.role ?? 'user') === 'user');
  const preview = tidy(lastUser ? textOf(lastUser.content ?? lastUser.parts) : textOf(body.input ?? body.prompt));
  const system = body.system ?? (body.systemInstruction as { parts?: unknown } | undefined)?.parts;
  const messages: [string, string][] = [
    ...(system ? [['system', tidy(textOf(system))] as [string, string]] : []),
    ...list.slice(-8).map((m) => [String(m.role ?? 'user'), tidy(textOf(m.content ?? m.parts))] as [string, string]),
  ];
  return { preview, messages: messages.length > 1 ? messages : [] };
}

/** The answer text of a complete JSON response in any of the three wire formats. */
export function answerText(json: unknown): string {
  const d = json as { choices?: { message?: { content?: unknown }; text?: unknown }[]; candidates?: { content?: { parts?: unknown } }[]; content?: unknown };
  const c = d?.choices?.[0];
  return textOf(c?.message?.content) || textOf(c?.text) || textOf(d?.candidates?.[0]?.content?.parts) || textOf(d?.content);
}

/** About how many tokens a text is: used only when a provider reports none, and marked as an estimate. */
export const roughTokens = (chars: number) => Math.ceil(chars / 4);
