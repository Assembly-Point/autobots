// @ts-check
// Empty states that say what to do next. Not "No files found" but "No files yet" with the button that adds the first one.
// Styles live in design.css.
import { h, ico } from './dom.js';

/**
 * @typedef {object} EmptyAction
 * @property {string} label
 * @property {string} [href] a link (another tab, a page)
 * @property {() => void} [run] a button
 * @property {boolean} [primary]
 */
/**
 * @param {{ icon?: string, title: any, text?: any, actions?: (EmptyAction | null | false)[], boxed?: boolean }} opts
 *   title   what the place is and that it is empty, in a few words ("No tasks yet")
 *   text    one sentence: what will appear here, or what to do to fill it
 *   actions the next step, as buttons; the first is the main one unless `primary` says otherwise
 *   boxed   wrap it in a .box, like the list it stands in for
 */
export function emptyState({ icon = 'inbox', title, text, actions = [], boxed = false }) {
  const acts = actions.filter(Boolean);
  const btn = (a, i) => {
    const cls = `btn sm${(a.primary ?? i === 0) ? ' primary' : ''}`;
    return a.href ? h('a', { class: cls, href: a.href }, a.label) : h('button', { type: 'button', class: cls, onclick: a.run }, a.label);
  };
  const el = h('div', { class: 'empty-state' },
    h('span', { class: 'es-ico', 'aria-hidden': 'true' }, ico(icon, '', 20)),
    h('div', { class: 'es-t' }, title),
    text ? h('p', { class: 'es-p' }, text) : null,
    acts.length ? h('div', { class: 'es-acts' }, acts.map(btn)) : null);
  return boxed ? h('div', { class: 'box' }, el) : el;
}
