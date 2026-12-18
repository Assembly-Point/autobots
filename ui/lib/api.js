// @ts-check
// Talking to the runner: api() for every request, the thin busy bar, the hosted-copy flag and the sign-in form.
import { toast } from './dialog.js';
import { $, h } from './dom.js';
import { noteApiError } from './error-report.js';
import { readJson } from './json.js';

// ───────── api ─────────
// Requests in flight drive the thin bar under the header. It appears only if a request takes over 150 ms.
let inflight = 0;
let busyTimer = 0;
function busyBar() {
  clearTimeout(busyTimer);
  busyTimer = setTimeout(() => $('#busy')?.classList.toggle('on', inflight > 0), 150);
}
// Set when the page is the hosted read-only copy (docs/hosting.md) (the Worker marks its API answers).
export let hosted = false;
/** Mark the page as the read-only hosted copy. */
export function setHosted() { hosted = true; }
// Set once the runner has accepted a request, so a later 401 means the token stopped working, not that none was given.
let answered = false;
/**
 * Call the runner. GET without a body, POST with one. Throws an Error carrying the server's message on a failed answer.
 * @param {string} path
 * @param {unknown} [body]
 * @param {(what: 'headers' | 'bytes', n?: number) => void} [progress] reports the headers, then bytes read so far
 * @returns {Promise<any>}
 */
export async function api(path, body, progress) {
  inflight++;
  busyBar();
  try {
    // Relative, so the same files work at / on this computer and under /autobots/ on the hosted copy.
    const r = await fetch(path.replace(/^\//, ''), { method: body !== undefined ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-autobots': '1' }, body: body !== undefined ? JSON.stringify(body) : undefined });
    progress?.('headers');
    if (r.headers.get('x-autobots-hosted')) hosted = true;
    if (r.status === 401 && hosted) {
      location.reload(); // the hosted session ended: the reload shows the Google sign-in page
      throw new Error('sign in required');
    }
    if (r.status === 401) {
      showLogin();
      throw new Error('sign in required');
    }
    let j;
    if (progress && r.body) {
      // Read the body in pieces so the first-load screen can show how much has arrived.
      const reader = r.body.getReader();
      const parts = [];
      let loaded = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        loaded += value.length;
        progress('bytes', loaded);
      }
      j = readJson(await new Blob(parts).text(), r);
    } else j = readJson(await r.text().catch(() => ''), r);
    if (r.ok) answered = true;
    if (!r.ok) {
      const e = Object.assign(new Error(j.error?.message || `HTTP ${r.status}`), { report: { status: r.status, method: body !== undefined ? 'POST' : 'GET', url: path, body: JSON.stringify(j).slice(0, 2000), code: j.error?.code } });
      noteApiError(e);
      throw e;
    }
    return j;
  } catch (e) {
    // A network failure (the runner is down) never reaches the !r.ok branch: note it here too.
    // The browser's own words ("Failed to fetch", "Load failed") say nothing useful, so say what happened and what to do.
    if (e instanceof TypeError) {
      const net = Object.assign(new Error('Cannot reach autobots. Check that it is still running, then try again.'), { cause: e, report: { method: body !== undefined ? 'POST' : 'GET', url: path, browser: e.message } });
      noteApiError(net);
      throw net;
    }
    throw e;
  } finally {
    inflight--;
    busyBar();
  }
}

export function showLogin() {
  // Say why the form is here: a token that worked a moment ago changed or the session ended, or this copy is shared
  // on the network and asks for the token from its config file.
  const why = answered ? 'The token stopped working. It may have changed in the config file; enter the new one.' : 'This autobots is shared on your network, so it asks for its token: "token" in its config file, or AUTOBOTS_TOKEN.';
  $('#app').replaceChildren(
    h('div', { class: 'box', style: 'max-width:420px;margin:60px auto;padding:20px' }, h('h2', null, 'Enter the access token'), h('p', { class: 'muted' }, why), h('form', { onsubmit: async (e) => { e.preventDefault(); try { await api('/api/login', { token: e.target.t.value }); location.reload(); } catch (x) { toast(x.message, true); } } },
        h('input', { name: 't', type: 'password', autocomplete: 'current-password', required: true, autofocus: true, 'aria-label': 'Token' }), h('div', { style: 'margin-top:12px' }, h('button', { class: 'btn primary' }, 'Continue')))),
  );
}
