// @ts-nocheck: moved out of index.html so the CSP can refuse inline scripts.
import '../lib/seasonal-boot.js';
const out = document.getElementById('out');
const err = document.getElementById('err');
const dot = document.getElementById('dot');
const row = (k, v) => { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; out.append(dt, dd); };
const dur = (s) => { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return [d && `${d} d`, (d || h) && `${h} h`, `${m} min`].filter(Boolean).join(' '); };
async function tick() {
  try {
    const r = await fetch('../api/health', { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status === 401 ? 'Sign in on the dashboard first' : `Server answered ${r.status}`);
    const i = await r.json();
    out.replaceChildren();
    row('Status', i.status);
    row('Version', i.version);
    row('Commit', i.commit || 'unknown');
    row('Built', i.builtAt ? new Date(i.builtAt).toLocaleString() : 'unknown');
    row('Started', new Date(i.startedAt).toLocaleString());
    row('Uptime', dur(i.uptimeSeconds));
    err.hidden = true;
    dot.className = 'dot ok';
  } catch (e) {
    err.textContent = e.message === 'Failed to fetch' ? 'Server not reachable' : e.message;
    err.hidden = false;
    dot.className = 'dot error';
  }
}
tick();
setInterval(tick, 5000);
