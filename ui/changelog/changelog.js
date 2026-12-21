// @ts-nocheck: moved out of index.html so the CSP can refuse inline scripts.
import '../lib/seasonal-boot.js';
import { md } from '../lib/markdown.js';
const out = document.getElementById('out');
try {
  const r = await fetch('../api/changelog', { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status === 401 ? 'Sign in on the dashboard first' : `Server answered ${r.status}`);
  const { markdown } = await r.json();
  out.replaceChildren(md(markdown.replace(/^# Changelog\s*/, '')));
} catch (e) { out.textContent = e.message; }
