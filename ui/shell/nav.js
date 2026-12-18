// @ts-check
// The current view, the page list and the Settings sections.
import { ico } from '../lib/dom.js';
import { loadView } from '../lib/prefs.js';
import { S } from '../state.js';

// ───────── shell ─────────
// Starts with the filters you left (Tasks filter, project, search text, Requests app), so a reload shows the same list.
/** @type {Record<string, any>} */
export const view = { name: 'home', ...loadView().filters };
/** Every page the address can name. Only Home, Projects and Settings are in the sidebar; the rest are reached from them (and from Ctrl+K). */
export const TABS = [['home', 'Home'], ['team', 'Agents'], ['tasks', 'Tasks'], ['projects', 'Projects'], ['ide', 'Ask AI'], ['branches', 'Branches'], ['ideas', 'Ideas'], ['providers', 'Providers'], ['usage', 'Subscriptions'], ['requests', 'Request log'], ['carte', 'Carte'], ['activity', 'Activity'], ['computers', 'Computers'], ['onboarding', 'Setup'], ['settings', 'Settings']];
/** The sections of Settings, in order. Each keeps its own address (#providers, #usage, ...), so old links still work. */
export const SETTINGS_PAGES = [['settings', 'General', 'settings'], ['providers', 'Providers', 'providers'], ['usage', 'Subscriptions', 'usage'], ['computers', 'Computers', 'computers'], ['requests', 'Request log', 'requests'], ['onboarding', 'Setup', 'onboarding']];
export const inSettings = (/** @type {string} */ name) => SETTINGS_PAGES.some(([k]) => k === name);
/** Once setup is finished (or on the read-only copy, which has none) the Setup section goes away. The page itself stays reachable at #onboarding. */
// Skipping setup with steps still to do keeps it in Settings, so it can be found again.
export const setupHidden = () => !S.onboarding || (S.onboarding.done && !S.onboarding.steps?.some((s) => s.status === 'todo'));
export const settingsPages = () => SETTINGS_PAGES.filter(([k]) => k !== 'onboarding' || !setupHidden() || view.name === 'onboarding');
/** The pages worth a spot in a "Go to" menu. */
export const navTabs = () => TABS.filter(([k]) => ['home', 'projects', 'tasks', 'ideas', 'activity', 'settings'].includes(k));
export const tabIcon = (k) => {
  const s = document.createElement('span');
  s.className = 'ico';
  s.setAttribute('aria-hidden', 'true');
  s.append(ico(k, '', 16));
  return s;
};
