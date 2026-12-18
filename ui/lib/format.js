// @ts-check
// Formatting: relative times ("3m ago") kept ticking, durations, sizes and compact numbers.
import { h } from './dom.js';

// ───────── formatting ─────────
/** @param {number} n */
const pad = (n) => String(n).padStart(2, '0');
/** @param {number} t ms timestamp */
export function ago(t) {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
/** Time left until a future moment: "in 42m". */
function until(t) {
  const s = Math.round((t - Date.now()) / 1000);
  if (s < 5) return 'any moment';
  if (s < 60) return `in ${s}s`;
  if (s < 3600) return `in ${Math.ceil(s / 60)}m`;
  if (s < 86400) return `in ${Math.floor(s / 3600)}h ${pad(Math.floor((s % 3600) / 60))}m`;
  return `in ${Math.floor(s / 86400)}d`;
}
/** Whole hours past a day: "9d 2h" (always both parts: a bare "9d" would need a catalog pattern that also matches words ending in d). */
const days = (hours) => `${Math.floor(hours / 24)}d ${hours % 24}h`;
function elapsed(t) {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 3600) return `${Math.floor(s / 60)}m ${pad(s % 60)}s`;
  // Past a day, "216h 12m" is hard to read: days and hours.
  return s < 86400 ? `${Math.floor(s / 3600)}h ${pad(Math.floor((s % 3600) / 60))}m` : days(Math.floor(s / 3600));
}
export const fmtWhen = (t, mode) => (mode === 'ago' ? ago(t) : mode === 'in' ? until(t) : elapsed(t));
/** A time that keeps itself current: "3m ago", "in 42m" or elapsed. @type {(t: number, mode?: 'ago' | 'in' | 'elapsed') => HTMLElement} */
export const when = (t, mode = 'ago') => {
  const v = fmtWhen(t, mode);
  return Object.assign(h('span', { 'data-t': t, 'data-m': mode, title: new Date(t).toLocaleString() }, v), { _t: v });
};
function tick() {
  // Compare with what was last written, not with textContent (the page may show it translated). Writing the same "3m ago"
  // every second replaced hundreds of text nodes a second on Activity, each one then run through the translator.
  for (const e of /** @type {NodeListOf<HTMLElement & { _t?: string }>} */ (document.querySelectorAll('[data-t]'))) {
    const v = fmtWhen(+e.dataset.t, e.dataset.m);
    if (e._t !== v) (e._t = v), (e.textContent = v);
  }
}
setInterval(tick, 1000);
/** 75s → "1m 15s", 3900000 → "1h 05m". */
/** @param {number} ms */
export function fmtDur(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${pad(s % 60)}s`;
  return m < 1440 ? `${Math.floor(m / 60)}h ${pad(m % 60)}m` : days(Math.floor(m / 60));
}
/** @param {number} ms */
export const fmtMs = (ms) => (ms < 60000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.floor(ms / 60000)}m ${pad(Math.floor((ms % 60000) / 1000))}s`);
export const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

// Compact human units: 8400 -> "8.4k", 2213 ms -> "2.2 s", 312 ms -> "312 ms".
export const compact = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
export const niceMs = (ms) => (ms == null ? '–' : ms < 1000 ? `${ms} ms` : ms < 60000 ? `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s` : `${Math.round(ms / 60000)} min`);
/** @type {(n: number, one: string, many?: string) => string} */
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
/** @type {(ms: number) => Promise<void>} */
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Bytes as "812 B", "4.2 KB", "1.3 MB". @param {number} n */
export const fmtKB = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB` : `${(n / 1048576).toFixed(1)} MB`);
