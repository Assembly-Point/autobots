// @ts-check
// Settings is one place with sections down the side: General, Providers, Subscriptions, Computers, Request log and Setup.
import { h, ico } from '../lib/dom.js';
import { S } from '../state.js';
import { settingsPages, view } from '../shell/nav.js';

const cap = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1);
/** Wraps the section that is open with the section list. @param {Node} body */
export function settingsFrame(body) {
  const pages = settingsPages();
  const failing = S.providers.filter((p) => p.health.status === 'error').length;
  const attn = (/** @type {string} */ k) => (k === 'providers' && failing ? (failing === 1 ? 'a provider is failing' : `${failing} providers are failing`) : k === 'onboarding' && S.onboarding && !S.onboarding.done ? 'setup is not finished' : '');
  return h('div', { class: 'set' },
    h('nav', { class: 'set-nav', 'aria-label': 'Settings sections' }, h('h2', null, 'Settings'), pages.map(([k, label, icon]) =>
      // The dot is tiny, so the whole row carries its reason on hover.
      h('a', { href: `#${k}`, 'aria-current': view.name === k ? 'page' : null, title: attn(k) ? cap(attn(k)) : null }, ico(icon, '', 16), label, attn(k) ? [h('span', { class: 'set-attn', 'aria-hidden': 'true' }), h('span', { class: 'sr-only' }, ', ', attn(k))] : null))),
    h('div', { class: 'set-body' }, body));
}
