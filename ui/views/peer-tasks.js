// @ts-check
// Tasks that run on the other linked computers, listed under your own and steered from here.
// Every action is sent to the owning computer (POST /api/peers/act), which does it with its own token and rules.
import { api } from '../lib/api.js';
import { toast } from '../lib/dialog.js';
import { h, ico } from '../lib/dom.js';
import { when } from '../lib/format.js';
import { S, STATUS, badge } from '../state.js';

const LABEL = { approve: 'Approve', retry: 'Retry', cancel: 'Cancel', merge: 'Merge' };
const DONE = { approve: 'Approved', retry: 'Queued again', cancel: 'Cancelled', merge: 'Merging…' };

/** Ask another computer to do something. Shows its answer, or why it could not. */
export async function actOn(computer, path, body, ok, btn) {
  try {
    await api('/api/peers/act', { name: computer, path, body: body ?? {} });
    if (ok) toast(`${ok} on ${computer}`);
  } catch (e) {
    toast(e.message, true);
    // A refused action pushes no new state, so the button would stay disabled until the next update: free it now.
    if (btn) btn.disabled = false;
  }
}

/** The other computers that share their tasks, online or not (offline ones show their last known list). */
export const linked = () => (S.computers || []).filter((c) => !c.self && c.feed);

/**
 * One box per linked computer with its matching tasks.
 * @param {(t: any) => boolean} match status filter and search
 * @param {string} [repo] only this project
 */
export function peerTasks(match, repo) {
  if (S.hosted) return [];
  return linked().map((c) => {
    const list = c.feed.tasks.filter((t) => (!repo || t.repo === repo) && match(t));
    if (!list.length) return null;
    return h('div', { class: 'box', style: 'margin-top:12px' },
      h('div', { class: 'meta', style: 'padding:8px 12px;display:flex;gap:8px;align-items:center' }, h('span', { class: `dot ${c.online ? 'ok' : 'error'}`, style: 'margin:0' }), h('b', null, `On ${c.name}`), c.online ? (c.feedStale ? h('span', null, 'could not refresh this list, showing the last one') : null) : [h('span', null, 'offline, last known list'), c.seenAt ? h('span', null, '· last seen ', when(c.seenAt)) : null]),
      // An offline computer's list is a memory: no spinning icon, dimmed, so it never reads as live.
      list.map((t) => h('div', { class: `row${c.online ? '' : ' muted'}`, 'data-task': t.id, title: `Task ${t.id} on ${c.name}` },
        h('span', { class: `row-ico s-${t.status}`, 'aria-hidden': 'true' }, ico(t.status, t.status === 'running' && c.online ? 'spin' : '')),
        h('div', { class: 'grow' }, h('div', { 'data-notr': '' }, t.title), h('div', { class: 'meta' }, h('span', null, t.repo), h('span', null, 'updated ', when(t.updated)), t.note ? h('span', null, t.note) : null,
          // The task's details live on its own computer: its dashboard opens the task panel from #tasks/<id>.
          c.online && /^https?:\/\//.test(c.url || '') ? h('a', { href: `${c.url.replace(/\/$/, '')}/#tasks/${encodeURIComponent(t.id)}`, target: '_blank', rel: 'noreferrer' }, `open on ${c.name}`) : null)),
        c.online ? badge(t.status) : h('span', { class: 'st' }, h('span', null, 'Last known:'), ' ', h('span', null, STATUS[t.status] || t.status)),
        c.online ? t.actions.map((a) => h('button', { class: `btn sm${a === 'cancel' ? ' danger' : ''}`, type: 'button', onclick: (e) => { const b = e.currentTarget; b.disabled = true; actOn(c.name, `/api/tasks/${t.id}/${a}`, {}, DONE[a], b); } }, LABEL[a])) : null)));
  }).filter(Boolean);
}
