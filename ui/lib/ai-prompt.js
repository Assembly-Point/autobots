// @ts-check
// Builds the "Copy for AI" prompt: a plain-text report of an error that a user can paste into an AI assistant.
// Pure (no DOM), so test/ai-prompt.test.ts can import it. Secrets and personal data are redacted before anything is copied.

const APP = 'autobots';
const RULES = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[redacted key]'],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '$1 [redacted]'],
  [/\b(sk|pk|rk|ghp|gho|ghs|github_pat|xox[abp]|AIza|ya29)[-_A-Za-z0-9.]{12,}/g, '[redacted token]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g, '[redacted token]'],
  [/(["']?(?:api[_-]?key|token|secret|password|passwd|pwd|authorization|cookie|session|access[_-]?key|refresh[_-]?token)["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;&"'}]+)/gi, '$1[redacted]'],
  [/([?&](?:key|token|access_token|api_key|apikey|secret|password|code|sig|signature)=)[^&\s#]+/gi, '$1[redacted]'],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[redacted email]'],
  [/\b[A-Za-z0-9+/_-]{40,}={0,2}(?=\s|$|["',;])/g, '[redacted token]'],
  [/([A-Za-z]:[\\/]Users[\\/])[^\\/\s]+/gi, '$1<user>'],
  [/(\/(?:home|Users)\/)[^/\s]+/g, '$1<user>'],
];
/** Remove tokens, passwords, emails and the user name in paths from free text. @param {unknown} s */
export function redact(s) {
  let out = String(s ?? '');
  for (const [re, to] of RULES) out = out.replace(/** @type {RegExp} */ (re), /** @type {string} */ (to));
  return out;
}
/** A URL without its query string or credentials. @param {string} u */
export function safeUrl(u) {
  try {
    const x = new URL(u, 'http://localhost');
    return redact(`${x.pathname}${x.search ? '?[query removed]' : ''}${x.hash ? x.hash : ''}`);
  } catch { return redact(u); }
}
/** The first project file named in a stack trace or message, else the endpoint. @param {string} text */
export function likelyFile(text) {
  // A browser stack names http://host:port/lib/api.js, which is ui/lib/api.js in the repo.
  const t = String(text).replace(/node_modules[^\s)]*/g, '').replace(/https?:\/\/[^/\s]+\//g, 'ui/');
  const m = /([\w./\\-]+\.(?:js|ts|mjs|css|html)):(\d+)/.exec(t);
  return m ? m[0].replace(/^.*?(ui|src)[\\/]/, '$1/').replace(/\\/g, '/') : '';
}
const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}\n[cut, ${s.length - n} more characters]` : s);

/**
 * @typedef {{ app?: string, version?: string, commit?: string, builtAt?: string, doing?: string, expected?: string,
 *   message: string, code?: string, stack?: string, status?: number, method?: string, url?: string, body?: string,
 *   at?: Date, screen?: string, env?: string, actions?: string[], file?: string }} ErrorInfo
 */
/** Build the prompt text. @param {ErrorInfo} i */
export function buildPrompt(i) {
  const app = i.app || APP;
  const ver = i.version || 'unknown version';
  const msg = redact(i.message || 'Unknown error');
  const stack = i.stack ? redact(i.stack) : '';
  const file = i.file || likelyFile(stack) || '';
  const lines = [
    `This error happened in ${app} ${ver}. Find the cause and fix it.`,
    '',
    '## What was happening',
    `The user was: ${redact(i.doing) || 'using the app (unknown which action)'}`,
    `They expected: ${redact(i.expected) || 'it to work without an error'}`,
    `Instead: ${i.status ? `a request failed with an error message shown on screen` : 'an error message appeared'}: "${clip(msg, 300)}"`,
    '',
    '## Error',
    `Message: ${clip(msg, 1500)}`,
  ];
  if (i.code) lines.push(`Code: ${redact(i.code)}`);
  if (i.status) lines.push(`HTTP status: ${i.status}`);
  if (i.url) lines.push(`Request: ${i.method || 'GET'} ${safeUrl(i.url)}`);
  if (i.body) lines.push('Response body:', clip(redact(i.body), 1500));
  if (stack) lines.push('Stack trace:', clip(stack, 3000));
  lines.push('', '## Context',
    `Time: ${(i.at || new Date()).toISOString()}`,
    `Screen: ${i.screen ? redact(i.screen) : 'unknown'}`,
    `App: ${app} ${ver}${i.commit ? `, build ${i.commit}` : ''}${i.builtAt ? ` (${i.builtAt})` : ''}`,
    `Browser / OS: ${redact(i.env) || 'unknown'}`);
  const acts = (i.actions || []).slice(-10);
  lines.push(acts.length ? 'Last user actions (oldest first):' : 'Last user actions: none recorded', ...acts.map((a, n) => `${n + 1}. ${redact(a)}`));
  if (file) lines.push('', '## Likely place', file);
  return lines.join('\n');
}
