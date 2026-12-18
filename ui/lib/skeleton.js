// @ts-check
// Skeletons: the shape of what is coming, shown while it loads, so no screen waits blank or on a bare "Loading…".
// Same shapes as storage's loading.tsx (list, grid, detail, form, cards, text), plus table and log for this app.
// Styles live in design.css. Under reduced motion the shimmer stops and the grey shapes stay.
import { h } from './dom.js';

/** @typedef {'list' | 'grid' | 'cards' | 'table' | 'detail' | 'form' | 'text' | 'log'} SkeletonShape */

/**
 * One grey block standing in for text, an image or a control until its data arrives.
 * @param {string} [cls] extra classes, such as 'sk-pill' or 'sk-round'
 * @param {string | number} [width] CSS width (a number is pixels)
 * @param {string | number} [height] CSS height (a number is pixels)
 */
export function skel(cls = '', width, height) {
  const px = (v) => (typeof v === 'number' ? `${v}px` : v);
  const style = [width != null ? `width:${px(width)}` : '', height != null ? `height:${px(height)}` : ''].filter(Boolean).join(';');
  return h('i', { class: `sk ${cls}`.trim(), style: style || null, 'aria-hidden': 'true' });
}

// Widths vary row to row, so the skeleton reads as text and not as a grid of bars.
const vary = (i, base, spread) => `${base + ((i * 17) % spread)}%`;

/** @param {SkeletonShape} shape @param {number} n */
function body(shape, n) {
  const rows = (count, make) => Array.from({ length: count }, (_, i) => make(i));
  switch (shape) {
    case 'list':
      return h('div', { class: 'sk-list' }, rows(n, (i) => h('div', { class: 'sk-row' },
        skel('sk-dot'),
        h('div', { class: 'sk-col' }, skel('', vary(i, 45, 35)), skel('sk-sm', vary(i, 20, 25))),
        skel('sk-pill'))));
    case 'grid':
      return h('div', { class: 'sk-grid' }, rows(n, (i) => h('div', { class: 'sk-tile' }, skel('sk-square'), skel('', vary(i, 55, 35)), skel('sk-sm', '40%'))));
    case 'cards':
      return h('div', { class: 'sk-cards' }, rows(n, (i) => h('div', { class: 'sk-card' }, skel('', vary(i, 40, 30)), skel('sk-sm', '90%'), skel('sk-sm', vary(i, 55, 30)))));
    case 'table':
      return h('div', { class: 'sk-table' }, rows(n, (i) => h('div', { class: 'sk-tr' }, skel('', vary(i, 50, 40)), skel('sk-sm'), skel('sk-sm'), skel('sk-pill'))));
    case 'detail':
      return h('div', { class: 'sk-detail' },
        h('div', { class: 'sk-col' }, skel('sk-title', '60%'), skel('sk-sm', '35%')),
        h('div', { class: 'sk-acts' }, skel('sk-btn'), skel('sk-btn sk-ghost')),
        rows(Math.max(1, n - 1), (i) => h('div', { class: 'sk-section' }, skel('sk-sm', '25%'), skel('', '100%'), skel('', vary(i, 60, 30)))));
    case 'form':
      return h('div', { class: 'sk-form' }, rows(n, (i) => h('div', { class: 'sk-field' }, skel('sk-sm', vary(i, 20, 20)), skel('sk-input'))), skel('sk-btn'));
    case 'log':
      return h('div', { class: 'sk-log' }, rows(n, (i) => skel('sk-sm', vary(i, 30, 65))));
    case 'text':
    default:
      return h('div', { class: 'sk-text' }, rows(n, (i) => skel('', i === n - 1 ? '62%' : vary(i, 88, 12))));
  }
}
const COUNTS = { list: 6, grid: 8, cards: 3, table: 6, detail: 3, form: 3, text: 4, log: 8 };

/**
 * A loading state for one part of a page (a list, a panel, a dialog body). Screen readers hear `label`; sighted
 * people see the shape. Swap it for the real content when the data arrives, in the same spot, so nothing jumps.
 * @param {SkeletonShape} [shape]
 * @param {{ label?: string, count?: number, boxed?: boolean }} [opts] `boxed` wraps it in a .box like the list it stands for
 */
export function skeleton(shape = 'text', { label = 'Loading…', count, boxed = false } = {}) {
  const el = h('div', { class: `sk-block${boxed ? ' box' : ''}`, role: 'status', 'aria-busy': 'true', 'data-shape': shape },
    h('span', { class: 'sr-only' }, label),
    body(shape, count ?? COUNTS[shape] ?? 4));
  return el;
}

/**
 * A whole page while its data loads: the real title when there is one, a line that says what is being read, and the
 * shape of what is coming.
 * @param {SkeletonShape} shape
 * @param {{ title?: string, label?: string, count?: number }} [opts]
 */
export function pageSkeleton(shape, { title, label = 'Loading…', count } = {}) {
  return h('div', { class: 'sk-page-wrap' },
    title ? h('h2', null, title) : skel('sk-h'),
    h('p', { class: 'muted sm sk-label' }, label),
    skeleton(shape, { label, count, boxed: shape === 'list' || shape === 'table' }));
}
