// @ts-check
// The current view, the tab list and the tab icons.
import { ico } from '../lib/dom.js';
import { loadView } from '../lib/prefs.js';
import { S } from '../state.js';

// ───────── shell ─────────
// Starts with the filters you left (Tasks filter, project, search text, Requests app), so a reload shows the same list.
/** @type {Record<string, any>} */
export const view = { name: 'home', ...loadView().filters };
export const TABS = [['home', 'Overview'], ['team', 'Agents'], ['tasks', 'Tasks'], ['projects', 'Projects'], ['ide', 'IDE'], ['branches', 'Branches'], ['ideas', 'Ideas'], ['providers', 'Providers'], ['usage', 'Subscriptions'], ['requests', 'Requests'], ['carte', 'Carte'], ['activity', 'Activity'], ['computers', 'Computers'], ['onboarding', 'Setup'], ['settings', 'Settings']];
/** Once setup is finished (or on the read-only copy, which has none) the Setup tab goes away; Settings links to it instead. */
export const setupHidden = () => !S.onboarding || S.onboarding.done;
/** The tabs to list in the sidebar, the More sheet and the Go to menu. The Setup page itself stays reachable at #onboarding. */
export const navTabs = () => TABS.filter(([k]) => k !== 'onboarding' || !setupHidden());
export const tabIcon = (k) => {
  const s = document.createElement('span');
  s.className = 'ico';
  s.setAttribute('aria-hidden', 'true');
  s.append(ico(k, '', 16));
  return s;
};
