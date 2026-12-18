// @ts-check
// Tiny DOM kit: h() and sv() build elements, ico() draws the vvd-icons set (icons.js).
import { ICONS } from './icons.js';
export const NS = 'http://www.w3.org/2000/svg';
/** First element matching a selector. Typed loosely: call sites know which element they asked for. @type {(s: string, r?: ParentNode) => any} */
export const $ = (s, r = document) => r.querySelector(s);

// ───────── tiny DOM kit ─────────
/**
 * Append children: skips null and false, flattens arrays, turns anything else into text.
 * @template {Node & ParentNode} E
 * @param {E} e
 * @param {any[]} kids
 * @returns {E}
 */
function add(e, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    e.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
  return e;
}
/**
 * Build an HTML element: attributes (`class`, `on*` listeners, `true` for a bare attribute) and children, as add() takes them.
 * @param {string} tag
 * @param {Record<string, any> | null} [a]
 * @param {...any} kids
 * @returns {any} typed loosely, like $(), because call sites set tag-specific properties
 */
export function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids);
  if ((tag === 'button' || tag === 'a') && e.classList.contains('btn') && !e.classList.contains('icon') && !e.querySelector('svg')) {
    const n = btnIcon(e.textContent);
    if (n) e.prepend(ico(n, '', e.classList.contains('sm') ? 13 : 15), ' ');
  }
  return e;
}
// Every labelled button gets the icon for its label, so no call site has to ask for one. Labels that start with a symbol
// or an emoji, and ones that end in "…" (a job in progress shows its own spinner), are left alone.
/** @type {[RegExp, string][]} */
const BTN_ICONS = [
  [/^fetch\b/i, 'fetch'], [/^pull\b/i, 'pull'], [/^push\b/i, 'push'], [/^commit\b/i, 'commit'],
  [/^(refresh|reload)\b/i, 'refresh'], [/^(new|add)\b/i, 'plus'], [/^copied/i, 'check'], [/^copy/i, 'copy'],
  [/^(remove|delete|clear)\b/i, 'trash'], [/^(resume|continue|test now|start)\b/i, 'play'], [/^(pause|keep open)\b/i, 'pause'],
  [/^stop\b/i, 'stop'], [/^cancel\b/i, 'cancelled'], [/^save\b/i, 'save'], [/^(send|plan it)\b/i, 'send'],
  [/^merge\b/i, 'merge'], [/^deploy/i, 'deploy'], [/^(retry|reset)/i, 'undo'], [/^(approve|queue)\b/i, 'check'],
  [/^(show more|history)\b/i, 'history'], [/^open\b/i, 'external'], [/^sign in/i, 'login'], [/^(edit caps|set a cap)\b/i, 'edit'],
  [/^(wrap|no wrap)\b/i, 'wrap'], [/^why\b/i, 'info'],
];
/** Change a button's label and keep its icon in step with it. */
/** @param {HTMLElement} b @param {string} text */
export function relabel(b, text) {
  const n = btnIcon(text);
  b.replaceChildren(...(n ? [ico(n, '', b.classList.contains('sm') ? 13 : 15), ' '] : []), text);
}
/** @param {unknown} label @returns {string} the icon name for a button label, or '' */
function btnIcon(label) {
  const t = String(label || '').trim();
  if (!t || t.endsWith('…') || !/^\p{L}/u.test(t)) return '';
  for (const [re, n] of BTN_ICONS) if (re.test(t)) return n;
  return '';
}
// One icon scale for the whole app: small (14), normal (16), large (20). Call sites may pass any size; it snaps to the nearest.
/** @param {string} n icon name @param {string} [cls] @param {number} [size] @returns {SVGSVGElement} */
export function ico(n, cls = '', size = 16) {
  const px = size <= 14 ? 14 : size <= 16 ? 16 : 20;
  const e = document.createElementNS(NS, 'svg');
  e.setAttribute('viewBox', '0 0 24 24');
  e.setAttribute('width', String(px));
  e.setAttribute('height', String(px));
  e.setAttribute('class', `ico ${cls}`);
  // Icons sit next to words or inside named buttons: a screen reader would only say "image" for each one.
  e.setAttribute('aria-hidden', 'true');
  e.innerHTML = ICONS[n] || ''; // static, trusted strings only
  return e;
}
// Icons written in index.html are empty <svg data-ico="name"> placeholders, filled here.
for (const e of document.querySelectorAll('svg[data-ico]')) {
  e.setAttribute('viewBox', '0 0 24 24');
  e.setAttribute('aria-hidden', 'true');
  e.innerHTML = ICONS[e.getAttribute('data-ico') || ''] || '';
}
/** An SVG element, built like h(). @param {string} tag @param {Record<string, any> | null} [a] @param {...any} kids @returns {any} */
export function sv(tag, a, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(a || {})) if (v != null) e.setAttribute(k, v);
  for (const k of kids.flat(Infinity)) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
/** Replaces an element's children; like h(), skips null and flattens arrays. */
/** @type {(el: Element, ...kids: any[]) => Element} */
export const fill = (el, ...kids) => (el.replaceChildren(), add(el, kids));

/**
 * Props that make a clickable row reachable by keyboard: focusable, announced as a button, and opened with Enter or
 * Space. Spread into h()'s attributes. With no handler it adds nothing, so the row stays a plain row.
 * @param {((e: Event) => void) | null | undefined} fn
 */
export function pressable(fn) {
  if (!fn) return {};
  return {
    tabindex: '0', role: 'button', onclick: fn,
    onkeydown: (/** @type {KeyboardEvent} */ e) => {
      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ') && !e.repeat) (e.preventDefault(), fn(e));
    },
  };
}
