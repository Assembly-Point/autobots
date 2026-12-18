// @ts-check
// The Settings tab and themes.
import { api } from '../lib/api.js';
import { toast } from '../lib/dialog.js';
import { h } from '../lib/dom.js';
import { when } from '../lib/format.js';
import { canNotify, notifyOn, setNotify } from '../lib/task-notify.js';
import { addTemplate, setTemplates, templates } from '../lib/templates.js';
import { LANGS, currentLang, setLang } from '../lib/i18n.js';
import { PREF_CHOICES, loadPrefs, setPref } from '../lib/prefs.js';
import { skeleton } from '../lib/skeleton.js';
import { view } from '../shell/nav.js';
import { render } from '../shell/render.js';
import { S } from '../state.js';

// Themes. 'system' follows the OS; 'dark'/'light' are built in; the rest are custom (CSS in app.css).
export const THEMES = [
  { id: 'system', name: 'Match my computer', note: 'Light or dark, whichever your system uses' },
  { id: 'dark', name: 'Dark', note: 'Easy on the eyes at night', colors: ['#0d1117', '#4493f8', '#e6edf3'] },
  { id: 'light', name: 'Light', note: 'Plain white, easy on sunny days', colors: ['#ffffff', '#0967d6', '#1f2328'] },
];
export const currentTheme = () => { try { const t = localStorage.getItem('theme'); return THEMES.some((x) => x.id === t) ? t : 'system'; } catch { return 'system'; } };
export function applyTheme(id) {
  if (!id || id === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = id;
  try { localStorage.setItem('theme', id || 'system'); } catch {}
  if (view.name === 'settings') render(true);
}
/** Flip between light and dark, whatever the theme is now. */
export function toggleTheme() {
  const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}
/** Settings as one JSON file: the safe part of config.json, plus this browser's theme and saved prompts. No keys or tokens. */
async function exportAll() {
  try {
    const file = { config: await api('/api/settings/export'), theme: currentTheme(), templates: templates() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
    h('a', { href: url, download: 'autobots-settings.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) { toast(e.message, true); }
}
async function importAll(input) {
  const picked = input.files?.[0];
  if (!picked) return;
  try {
    let file;
    // A parser message ("Unexpected token…") tells nobody what went wrong: the file is simply not one of ours.
    try { file = JSON.parse(await picked.text()); } catch { file = null; }
    if (!file || typeof file !== 'object' || Array.isArray(file) || !('config' in file || 'templates' in file || 'theme' in file)) {
      toast('That is not an autobots settings file. Pick the .json file that Export settings saved.', true);
      input.value = '';
      return;
    }
    const r = file.config ? await api('/api/settings/import', { settings: file.config }) : { applied: [], ignored: [] };
    // Importing the same file twice must not list each saved prompt twice.
    if (Array.isArray(file.templates)) {
      const have = new Set(templates());
      setTemplates([...have, ...new Set(file.templates.filter((x) => typeof x === 'string' && x.trim() && !have.has(x)))]);
    }
    if (THEMES.some((x) => x.id === file.theme)) applyTheme(file.theme);
    const skipped = r.ignored?.length ? `${r.ignored.slice(0, 5).join(', ')}${r.ignored.length > 5 ? '…' : ''}` : '';
    // Settings are read at start-up: say how to restart, and say when the file changed nothing.
    const restart = 'Restart autobots to apply them: close its window, then start it again.';
    if (skipped) toast(r.applied.length ? `Settings imported. ${restart} Skipped ${r.ignored.length} unknown settings: ${skipped}.` : `No settings imported. Skipped ${r.ignored.length} unknown settings: ${skipped}.`, !r.applied.length);
    else toast(r.applied.length ? `Settings imported. ${restart}` : 'Nothing new to apply: the file had no settings.');
    render(true);
  } catch (e) { toast(`Could not import: ${e.message}`, true); }
  input.value = '';
}
function transferSection() {
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: (e) => importAll(e.currentTarget) });
  return [
    h('h3', null, 'Export and import'),
    h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('button', { type: 'button', class: 'btn', title: 'Keys, tokens, commands and project folders are left out: add the folders again in Setup on the new computer', onclick: exportAll }, 'Export settings'),
      h('button', { type: 'button', class: 'btn', onclick: () => input.click() }, 'Import settings'),
      input),
  ];
}
/** Text size, density and motion. Each choice applies at once and is remembered in this browser. */
function displaySection() {
  const p = loadPrefs();
  const LABEL = { text: 'Text size', density: 'Density', motion: 'Animations' };
  return [
    h('h3', null, 'Display'),
    h('div', { class: 'box' }, Object.entries(PREF_CHOICES).map(([k, choices]) => h('div', { class: 'pref-row' },
      h('b', { id: `pref-${k}` }, LABEL[k]),
      h('div', { class: 'seg', role: 'group', 'aria-labelledby': `pref-${k}` }, choices.map(([id, label]) =>
        h('button', { type: 'button', 'aria-pressed': p[k] === id ? 'true' : 'false', onclick: () => { setPref(/** @type {any} */ (k), id); render(true); } }, label)))))),
  ];
}
/** @type {{ version: string, commit: string, builtAt: string, startedAt: string } | null} */
let about = null;
let aboutAsked = false;
let aboutFailed = false;
/** Version and build stamp of the running server (GET /api/health), read once when Settings first opens. */
function aboutSection() {
  if (!aboutAsked) {
    aboutAsked = true;
    aboutFailed = false;
    api('/api/health').then((i) => { about = i; if (view.name === 'settings') render(true); }, () => { aboutFailed = true; if (view.name === 'settings') render(true); });
  }
  if (!about && aboutFailed) return [h('h3', null, 'About'), h('div', { class: 'box empty' }, h('span', { class: 's-failed' }, 'Could not read the version.'), ' ',
    h('button', { type: 'button', class: 'btn sm', onclick: () => { aboutAsked = false; render(true); } }, 'Try again'))];
  if (!about) return [h('h3', null, 'About'), skeleton('list', { label: 'Reading the version…', count: 4, boxed: true })];
  const repo = 'https://github.com/AldeRoberge/autobots';
  const rows = [
    ['Version', about.version],
    ['Commit', about.commit ? h('a', { href: `${repo}/commit/${about.commit}`, target: '_blank', rel: 'noreferrer', 'data-notr': true }, about.commit) : 'unknown'],
    ['Built', about.builtAt ? [new Date(about.builtAt).toLocaleString(), ' · ', when(Date.parse(about.builtAt))] : 'unknown'],
    ['Started', when(Date.parse(about.startedAt))],
  ];
  return [
    h('h3', null, 'About'),
    h('div', { class: 'box' }, rows.map(([k, v]) => h('div', { class: 'row', style: 'padding:8px 16px;align-items:center;gap:8px;flex-wrap:wrap' },
      h('b', { style: 'min-width:90px' }, k), h('span', { style: 'flex:1;min-width:0;overflow-wrap:anywhere' }, v)))),
    h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' },
      h('a', { class: 'btn', href: 'changelog/' }, 'Changelog'),
      h('a', { class: 'btn', href: 'status/' }, 'Status'),
      h('a', { class: 'btn', href: 'api/openapi.json' }, 'API description')),
  ];
}
export function settingsView() {
  const cur = currentTheme();
  const grid = h('div', { class: 'theme-grid', role: 'group', 'aria-label': 'Theme' }, THEMES.map((t) => {
    // Swatch colors are inline so every card shows its own theme, whatever theme the page is in now.
    const sw = t.colors
      ? h('div', { class: 'sw', style: `background:${t.colors[0]};color:${t.colors[2]}`, 'aria-hidden': 'true' }, h('div', { class: 'sw-bar', style: `background:${t.colors[1]}` }), h('div', { class: 'sw-dots' }, t.colors.map((c) => h('i', { style: `background:${c}` }))))
      : h('div', { class: 'sw sw-sys', 'aria-hidden': 'true' }, h('div', { class: 'sw-bar' }));
    return h('button', { type: 'button', class: 'theme-opt', 'aria-pressed': cur === t.id ? 'true' : 'false', title: t.note, onclick: () => applyTheme(t.id) },
      sw, h('b', null, t.name), h('span', { class: 'muted sm' }, t.note));
  }));
  const lang = currentLang();
  const langs = h('div', { class: 'theme-grid', role: 'group', 'aria-label': 'Language' }, LANGS.map((l) =>
    h('button', { type: 'button', class: 'theme-opt', 'aria-pressed': lang === l.id ? 'true' : 'false', lang: l.id, 'data-notr': true, onclick: () => setLang(l.id) },
      h('b', null, l.name))));
  const redraw = () => render(true);
  const notify = canNotify() ? [
    h('h3', null, 'Notifications'),
    h('button', { type: 'button', class: 'btn', 'aria-pressed': notifyOn() ? 'true' : 'false', onclick: async () => {
      const want = !notifyOn();
      if ((await setNotify(want)) !== want) toast('The browser refused notifications for this page', true);
      redraw();
    } }, notifyOn() ? 'Turn notifications off' : 'Notify me when tasks finish, fail or need me (while this page is open)'),
  ] : null;
  const saved = templates();
  const draft = h('input', { type: 'text', placeholder: 'A prompt you use often', 'aria-label': 'New saved prompt', style: 'flex:1 1 240px' });
  const addDraft = (e) => { e.preventDefault(); if (draft.value.trim()) (addTemplate(draft.value), redraw()); };
  const prompts = [
    h('h3', null, 'Saved prompts'),
    saved.length ? h('div', { class: 'box' }, saved.map((x, i) => h('div', { class: 'row', style: 'padding:8px 16px;align-items:center;gap:8px' },
      h('span', { style: 'flex:1;min-width:0;overflow-wrap:anywhere', 'data-notr': true }, x),
      // Removing is one click and Undo puts it back, so there is nothing to confirm.
      h('button', { type: 'button', class: 'btn sm', onclick: () => {
        setTemplates(saved.filter((_, j) => j !== i));
        redraw();
        toast('Prompt removed', false, { label: 'Undo', icon: 'undo', run: () => { setTemplates([...templates().slice(0, i), x, ...templates().slice(i)]); redraw(); } });
      } }, 'Remove')))) : null,
    h('form', { onsubmit: addDraft, style: 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap' }, draft, h('button', { type: 'submit', class: 'btn' }, 'Save prompt')),
  ];
  return h('div', { class: 'set-page' },
    h('h2', null, 'General'),
    h('h3', null, 'Appearance'),
    grid,
    displaySection(),
    h('h3', null, 'Language'),
    langs,
    notify,
    prompts,
    S.hosted ? null : transferSection(),
    aboutSection());
}
