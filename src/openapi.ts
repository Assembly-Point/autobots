import type { Route } from './http.ts';

// An OpenAPI 3.1 description built from the live route table, so it can never drift from the code.
// Served at GET /api/openapi.json and written to docs/openapi.json by `npm run openapi`.

/** `/^\/api\/tasks\/([^/]+)\/log$/` becomes `/api/tasks/{p1}/log`; a pattern with no closing `$` is a prefix and gets `/{rest}`. */
export function openApiPath(path: string | RegExp): string {
  if (typeof path === 'string') return path;
  let src = path.source.replace(/^\^/, '');
  const prefix = !src.endsWith('$');
  src = src.replace(/\$$/, '');
  let out = '';
  let n = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (c === '\\') { out += src[i + 1] === '/' ? '/' : src[i + 1]; i++; continue; }
    if (c === '(') {
      // Skip the whole group, character classes and nesting included.
      let depth = 1;
      let inClass = false;
      for (i++; i < src.length && depth > 0; i++) {
        const d = src[i]!;
        if (d === '\\') i++;
        else if (inClass) { if (d === ']') inClass = false; }
        else if (d === '[') inClass = true;
        else if (d === '(') depth++;
        else if (d === ')') depth--;
      }
      i--;
      out += `{p${++n}}`;
      continue;
    }
    out += c;
  }
  return prefix ? `${out.replace(/\/$/, '')}/{rest}` : out;
}

export function buildOpenApi(routes: readonly Route[], version: string) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of routes) {
    const p = openApiPath(r.path);
    const params = [...p.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
    const op: Record<string, unknown> = {
      operationId: `${r.method.toLowerCase()}${p.replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string | undefined) => (c ?? '').toUpperCase())}`,
      tags: [p.split('/')[1] === 'api' ? (p.split('/')[2] ?? 'api') : (p.split('/')[1] ?? 'root')],
      responses: { '200': { description: 'OK' }, '401': { description: 'Token required' } },
    };
    if (params.length) op.parameters = params;
    if (r.method === 'POST') op.requestBody = { content: { 'application/json': { schema: { type: 'object' } } } };
    (paths[p] ??= {})[r.method.toLowerCase()] = op;
  }
  return {
    openapi: '3.1.0',
    info: { title: 'autobots', version, description: 'The local autobots HTTP API. Send the access token as `Authorization: Bearer <token>`; POSTs from a browser also need `x-autobots: 1`.', license: { name: 'MIT', identifier: 'MIT' } },
    servers: [{ url: 'http://127.0.0.1:4790' }],
    components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
    security: [{ bearer: [] }],
    paths: Object.fromEntries(Object.entries(paths).sort(([a], [b]) => a.localeCompare(b))),
  };
}

// The gateway's OpenAPI document and its page (the Scalar viewer, as vvd-ai-proxy served at /docs). The paths are listed
// here by hand: the gateway's route table mixes strings and patterns, and the document is for people and SDK generators.

const operation = (summary: string, tag: string) => ({ summary, tags: [tag], responses: { '200': { description: 'OK' } } });

export function openapiDocument(version: string): Record<string, unknown> {
  return {
    openapi: '3.0.3',
    info: {
      title: 'autobots gateway',
      version,
      description: 'One OpenAI-compatible endpoint for every local and free or paid AI provider, with failover, the urgency gate and per-app usage. Tag each caller with `X-VVD-App: <name>`. Send `X-VVD-Urgency: 100` to let a request escalate from local models to cloud providers.',
    },
    paths: {
      '/v1/chat/completions': { post: operation('Chat completion (OpenAI format)', 'chat') },
      '/ai/v1/chat/completions': { post: operation('Chat completion, the path vvd-ai-proxy used', 'chat') },
      '/ai/v1/images/generations': { post: operation('Image generation, failing over between image providers', 'images') },
      '/ai/v1/images/edits': { post: operation('Image edits', 'images') },
      '/v1/models': { get: operation('Models of the providers that can answer', 'models') },
      '/openai/{path}': { post: operation('Transparent passthrough to the OpenAI API', 'passthrough') },
      '/anthropic/{path}': { post: operation('Transparent passthrough to the Anthropic API', 'passthrough') },
      '/gemini/{path}': { post: operation('Transparent passthrough to the Gemini API', 'passthrough') },
      '/health': { get: operation('Health: which providers have a key', 'status') },
      '/api/savings': { get: operation('Human time saved (estimated), per app and per day', 'reports') },
      '/api/costs': { get: operation('Costs per day, provider and app', 'reports') },
      '/api/summary': { get: operation('Compact summary for an assistant', 'reports') },
      '/api/audit': { get: operation('Who calls the gateway, and who is not identified', 'reports') },
      '/api/budgets': { get: operation('Spend limits per app (warn only)', 'budgets') },
      '/api/credits': { get: operation('Estimated credit left per provider', 'budgets') },
    },
  };
}

/** The page at /docs: the Scalar API reference, reading /openapi.json. */
// The one remote script: a pinned file with its hash (from data.jsdelivr.com), because /docs shares the dashboard's origin.
const SCALAR_JS = 'https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.76.0/dist/browser/standalone.js';

/** CSP for /docs only: the same as everywhere else, plus that exact script. */
export const SCALAR_CSP = `default-src 'none'; script-src ${SCALAR_JS}; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'`;

export const SCALAR_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>autobots · API</title></head><body>
<script id="api-reference" data-url="/openapi.json" data-configuration='{"withDefaultFonts":false}'></script>
<script src="${SCALAR_JS}" integrity="sha256-3LAnFSvyC/L23NZuj5+wc8Gp4nTPC5S5OafZmriUcGA=" crossorigin="anonymous"></script>
</body></html>`;
