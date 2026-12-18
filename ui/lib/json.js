// @ts-check
// Reading a reply body as JSON, apart from api.js so it can be tested without a page.

/**
 * The reply as JSON. An empty body is {}. A body that is not JSON on a good answer is an error: read as {}, the first
 * page load took it for a state with no tasks, threw while drawing, and sat at "Building the dashboard" for good.
 * On a failed answer the HTTP status says enough, so the body is just ignored.
 * @param {string} text @param {{ ok: boolean, status: number }} r
 */
export function readJson(text, r) {
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    if (!r.ok) return {};
    throw Object.assign(new Error(`Autobots sent a reply that could not be read (HTTP ${r.status}). A proxy or browser extension may have changed it; reload to try again.`), { report: { status: r.status, body: text.slice(0, 300) } });
  }
}
