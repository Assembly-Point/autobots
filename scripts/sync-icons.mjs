// Writes ui/lib/icons.js from the shared vvd-icons library. The dashboard has no build step and ships on its own, so the
// icons it uses are generated once and committed. Draw or change an icon in vvd-icons, then: node scripts/sync-icons.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = resolve(process.env.VVD_ICONS || join(root, '..', 'vvd-icons'));
const { iconParts } = await import(pathToFileURL(join(lib, 'src', 'index.mjs')).href);

// dashboard name -> vvd-icons name. A bare string means both are the same.
const NAMES = [
  // task states
  { queued: 'circle-dot', running: 'loader', planning: 'loader', delivered: 'git-merge', blocked: 'cancel', cancelled: 'cancel' },
  { inbox: 'circle-dashed', skipped: 'minus', error: 'alert', attention: 'alert', active: 'clock', done: 'circle-check' },
  { failed: 'circle-x', veto: 'cancel', approve: 'circle-check', cancel: 'circle-x', retry: 'rotate-cw' },
  // actions
  'check', 'undo', 'refresh', 'plus', 'copy', 'trash', 'play', 'pause', 'stop', 'save', 'send', 'edit', 'link', 'hash', 'tag', 'more',
  'history', 'info', 'close', 'key', 'pin', 'bolt', 'menu',
  { chev: 'chevron-right', chevron: 'chevron-right', chevDown: 'chevron-down', pr: 'git-pull-request', merge: 'git-merge', merged: 'git-merge' },
  { fetch: 'arrow-down-to-line', pull: 'download', push: 'upload', commit: 'git-commit', deploy: 'rocket', external: 'external-link' },
  { login: 'log-in', wrap: 'text-wrap', repo: 'folder', sparkle: 'sparkles', tool: 'wrench', arrowUp: 'arrow-up', arrowDown: 'arrow-down' },
  { arrowTop: 'arrow-up-to-line', grip: 'grip-vertical', theme: 'contrast', contrast: 'sun', open: 'panel-right', text: 'align-left' },
  { test: 'zap', goto: 'compass', reload: 'refresh', swatch: { icon: 'square', variant: 'filled' } },
  // navigation
  'home', 'settings', 'activity', 'search',
  { team: 'bot', ide: 'code', tasks: 'square-check', projects: 'folder-open', ideas: 'lightbulb', idea: 'lightbulb', branches: 'git-branch' },
  { branch: 'git-branch', stats: 'chart', providers: 'plug', carte: 'nodes', requests: 'arrow-left-right', usage: 'gauge' },
  { computers: 'monitor', computer: 'monitor', onboarding: 'list-checks', scout: 'search', you: 'user', logo: 'autobot' },
  // engines, providers and accounts
  'monitor', 'brain', 'square', 'wind', 'hexagon', 'shuffle', 'cloud', 'whale', 'llama', 'telescope', 'rock', 'compass', 'star',
  'bee', 'octopus', 'spiral', 'planet', 'globe', 'handshake', 'cursor', 'plug',
];

const entries = NAMES.flatMap((n) => (typeof n === 'string' ? [[n, n]] : Object.entries(n)));
const lines = entries.map(([name, spec]) => {
  const { icon, variant = 'outline' } = typeof spec === 'string' ? { icon: spec } : spec;
  const { inner } = iconParts(icon, { variant });
  // The filled square is the one solid icon: it has to say so itself, since .ico is stroked by CSS.
  const markup = variant === 'filled' ? inner.replace(/<mask[\s\S]*<\/defs>|<defs>|<g [^>]*>|<\/g>/g, '').replace(/\/>/g, ' fill="currentColor"/>') : inner;
  if (markup.includes("'")) throw new Error(`${name}: quote in markup`);
  return `  ${/^\w+$/.test(name) ? name : `'${name}'`}: '${markup}',`;
});

writeFileSync(join(root, 'ui', 'lib', 'icons.js'), `// @ts-check
// Generated from vvd-icons by scripts/sync-icons.mjs. Do not edit by hand. 24x24 grid, stroked with currentColor.
/** Icon name -> inner SVG markup (static, trusted strings). @type {Record<string, string>} */
export const ICONS = {
${lines.join('\n')}
};
`);
console.log(`ui/lib/icons.js: ${entries.length} icons from ${lib}`);
