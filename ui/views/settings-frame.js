// @ts-check
// Settings is one place with sections down the side: General, Providers, Subscriptions, Computers, Request log and Setup.
import { h, ico } from '../lib/dom.js';
import { S } from '../state.js';
import { settingsPages, view } from '../shell/nav.js';

/** Wraps the section that is open with the section list. @param {Node} body */
export function settingsFrame(body) {
  const pages = settingsPages();
  const attn = (/** @type {string} */ k) => (k === 'providers' && S.providers.some((p) => p.health.status === 'error') ? 'a provider is failing' : k === 'onboarding' && S.onboarding && !S.onboarding.done ? 'setup is not finished' : '');
  return h('div', { class: 'set' },
    h('nav', { class: 'set-nav', 'aria-label': 'Settings sections' }, h('h2', null, 'Settings'), pages.map(([k, label, icon]) =>
      h('a', { href: `#${k}`, 'aria-current': view.name === k ? 'page' : null }, ico(icon, '', 16), label, attn(k) ? [h('span', { class: 'set-attn', title: attn(k), 'aria-hidden': 'true' }), h('span', { class: 'sr-only' }, ', ', attn(k))] : null))),
    h('div', { class: 'set-body' }, body));
}
