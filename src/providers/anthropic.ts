import { oneLine } from '../util.ts';
import { call, fail, headers, root } from './client.ts';
import { ProviderError, type ChatMessage, type Resolved } from './types.ts';

// Anthropic's Messages API, called directly. The rest of autobots speaks OpenAI chat messages, so this file
// translates both ways: system prompt, tool calls and tool results.

type Block = { type: 'text'; text: string } | { type: 'tool_use'; id: string; name: string; input: unknown } | { type: 'tool_result'; tool_use_id: string; content: string };
type Msg = { role: 'user' | 'assistant'; content: Block[] };

/** OpenAI-style messages to a system string plus alternating user/assistant turns. Tool results ride in user turns. */
export function toAnthropic(messages: ChatMessage[]): { system: string; messages: Msg[] } {
  const system: string[] = [];
  const out: Msg[] = [];
  const push = (role: Msg['role'], block: Block) => {
    const last = out[out.length - 1];
    if (last && last.role === role) last.content.push(block);
    else out.push({ role, content: [block] });
  };
  for (const m of messages) {
    const text = typeof m.content === 'string' ? m.content : '';
    if (m.role === 'system') {
      if (text) system.push(text);
    } else if (m.role === 'tool') {
      push('user', { type: 'tool_result', tool_use_id: m.tool_call_id ?? '', content: text });
    } else if (m.role === 'assistant') {
      if (text) push('assistant', { type: 'text', text });
      for (const c of m.tool_calls ?? []) {
        let input: unknown = {};
        try {
          input = JSON.parse(c.function.arguments || '{}');
        } catch {
          // keep the empty object: the model sees its own call failed in the tool result
        }
        push('assistant', { type: 'tool_use', id: c.id, name: c.function.name, input });
      }
    } else if (text) push('user', { type: 'text', text });
  }
  // tool_result blocks must come first in a user turn.
  for (const m of out) m.content.sort((a, b) => Number(b.type === 'tool_result') - Number(a.type === 'tool_result'));
  if (!out.length || out[0]!.role !== 'user') out.unshift({ role: 'user', content: [{ type: 'text', text: '(start)' }] });
  return { system: system.join('\n\n'), messages: out };
}

/** OpenAI function tools to Anthropic tool definitions. */
export function toolsToAnthropic(tools: unknown[]): unknown[] {
  return tools.map((t) => {
    const f = ((t as { function?: Record<string, unknown> }).function ?? t) as { name?: string; description?: string; parameters?: unknown };
    return { name: f.name, ...(f.description ? { description: f.description } : {}), input_schema: f.parameters ?? { type: 'object', properties: {} } };
  });
}

interface Reply {
  content?: { type: string; text?: string; id?: string; name?: string; input?: unknown }[];
  stop_reason?: string;
  usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
}

/** One Messages API call, returned as an OpenAI-style assistant message. Throws ProviderError only. */
export async function chatAnthropic(p: Resolved, messages: ChatMessage[], tools: unknown[], signal: AbortSignal, usage?: { tokensIn?: number; tokensOut?: number }): Promise<ChatMessage> {
  const a = toAnthropic(messages);
  const body = {
    model: p.model,
    max_tokens: 16_000,
    ...(a.system ? { system: a.system } : {}),
    messages: a.messages,
    ...(tools.length ? { tools: toolsToAnthropic(tools) } : {}),
    ...p.extraBody,
  };
  const r = await call(p, root(p) + '/messages', { method: 'POST', headers: headers(p), body: JSON.stringify(body) }, signal, 300_000);
  if (!r.ok) await fail(p, r);
  let j: Reply;
  try {
    j = (await r.json()) as Reply;
  } catch {
    throw new ProviderError('server', p.id, 'response was not JSON');
  }
  if (j.stop_reason === 'refusal') throw new ProviderError('bad_request', p.id, 'the model declined this request');
  if (usage && j.usage) {
    const u = j.usage;
    usage.tokensIn = (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
    if (typeof u.output_tokens === 'number') usage.tokensOut = u.output_tokens;
  }
  const blocks = j.content ?? [];
  const text = blocks.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
  const calls = blocks.filter((b) => b.type === 'tool_use');
  if (!text && !calls.length) throw new ProviderError('server', p.id, oneLine(`response had no content (${j.stop_reason ?? 'no stop reason'})`, 120));
  return {
    role: 'assistant',
    content: text || null,
    ...(calls.length ? { tool_calls: calls.map((c) => ({ id: c.id ?? '', function: { name: c.name ?? '', arguments: JSON.stringify(c.input ?? {}) } })) } : {}),
  };
}
