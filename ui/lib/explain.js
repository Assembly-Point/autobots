// @ts-check
// Text that opens a short explanation when tapped. A title attribute does nothing on a phone, so a definition that
// matters goes here instead. Which ones are open is remembered in openKeys, so a live rebuild keeps them open.
import { h } from './dom.js';
import { openKeys } from '../state.js';

/**
 * @param {string} k key remembered in openKeys
 * @param {any} text the visible text (the button)
 * @param {any} explain what opens below it
 * @returns {[HTMLElement, HTMLElement]} the button and its panel, to place where they fit
 */
export function explainable(k, text, explain) {
  const open = openKeys.has(k);
  const panel = h('span', { class: 'explain', hidden: !open || null }, explain);
  const b = h('button', { class: 'linkish', type: 'button', 'aria-expanded': String(open) }, text, ' ', h('span', { class: 'pstat-q', 'aria-hidden': 'true' }, '?'));
  b.addEventListener('click', () => {
    const on = !openKeys.has(k);
    if (on) openKeys.add(k); else openKeys.delete(k);
    b.setAttribute('aria-expanded', String(on));
    panel.hidden = !on;
  });
  return [b, panel];
}
