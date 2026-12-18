// @ts-check
// The phone tab bar: Home, Projects and Settings, like the Claude app.
import { $, h } from '../lib/dom.js';
import { inSettings, tabIcon, view } from './nav.js';

const BAR = [['home', 'Home'], ['projects', 'Projects'], ['settings', 'Settings']];
export function paintTabbar(counts) {
  const cur = view.name === 'project' ? 'projects' : inSettings(view.name) ? 'settings' : view.name;
  const badge = { home: counts.home };
  $('#tabbar').replaceChildren(
    ...BAR.map(([k, label]) => h('a', { href: `#${k}`, 'aria-current': cur === k ? 'page' : null }, tabIcon(k), h('span', null, label), badge[k] ? h('i', { class: `tb-n${k === 'home' ? ' attn' : ''}` }, badge[k]) : null)));
}
