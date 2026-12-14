// @ts-check
// The global right-click menu. Self-contained: importing it installs it.
import { newTask } from '../dialogs/new-task.js';
import { act, toast } from './dialog.js';
import { $, h, ico } from './dom.js';
import { ICONS } from './icons.js';
import { askToggle } from '../panels/ask.js';
import { openTask } from '../panels/drawer.js';
import { navTabs, view } from '../shell/nav.js';
import { S, task } from '../state.js';
import { testProvider } from '../views/providers.js';
import { THEMES, applyTheme, currentTheme } from '../views/settings.js';

// ───────── global context menu (self-contained) ─────────
// Items: { label, icon, run, hint, danger, checked, current, sub: [items] } or { sep: true }.
// Submenus open on hover, click, Enter, Space or →, and close on ← or Escape. Every item is reachable by keyboard.
(() => {
  const svg = (k, cls) => {
    const s = document.createElement('span');
    s.className = cls;
    s.setAttribute('aria-hidden', 'true');
    if (ICONS[k]) s.append(ico(k, '', 16));
    return s;
  };
  // One entry per open panel: the root menu, then each open submenu.
  let stack = [];
  let returnFocus = null;
  let hoverTimer = 0;
  const copy = (text, msg = 'Copied') => navigator.clipboard.writeText(text).then(() => toast(msg), () => toast('Copy failed', true));
  const newTab = (url) => window.open(url, '_blank', 'noopener,noreferrer');
  const isOpen = () => stack.length > 0;
  function closeMenu(restore = false) {
    clearTimeout(hoverTimer);
    if (!stack.length) return;
    for (const p of stack) p.el.remove();
    stack = [];
    if (restore && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }
  // Close every panel deeper than `level`, and mark its trigger closed.
  function closeFrom(level) {
    while (stack.length > level + 1) {
      const p = stack.pop();
      p.el.remove();
      p.owner?.setAttribute('aria-expanded', 'false');
    }
  }
  const levelOf = (el) => stack.findIndex((p) => p.el.contains(el));
  const itemsIn = (level) => [...stack[level].el.querySelectorAll(':scope > .ctx-item')];

  function itemsFor(target) {
    const items = [];
    const sel = String(getSelection() || '').trim();
    if (sel) items.push({ label: 'Copy', icon: 'copy', run: () => copy(sel) });
    const a = target.closest('a[href]');
    if (a && !sel) {
      items.push({ label: 'Open link in new tab', icon: 'external', run: () => newTab(a.href) });
      items.push({ label: 'Copy link address', icon: 'link', run: () => copy(a.href) });
    }
    const tEl = target.closest('[data-task]');
    const t = tEl && S && task(tEl.dataset.task);
    if (t) {
      if (items.length) items.push({ sep: true });
      const pr = t.attempts?.findLast?.((x) => x.prUrl)?.prUrl;
      items.push({ label: 'Open task', icon: 'open', run: () => openTask(t.id) });
      if (pr) items.push({ label: 'Open pull request', icon: 'pr', run: () => newTab(pr) });
      if (t.status === 'inbox') items.push({ label: 'Approve', icon: 'approve', run: () => act(`/api/tasks/${t.id}/approve`, {}, 'Approved') });
      if (t.status === 'blocked' || t.status === 'cancelled') items.push({ label: 'Retry', icon: 'retry', run: () => act(`/api/tasks/${t.id}/retry`, {}, 'Queued again') });
      items.push({
        label: 'Copy',
        icon: 'copy',
        sub: [
          { label: 'Task id', icon: 'hash', run: () => copy(t.id, 'Task id copied') },
          { label: 'Task title', icon: 'text', run: () => copy(t.title, 'Title copied') },
          { label: 'Link to this task', icon: 'link', run: () => copy(`${location.origin}${location.pathname}#tasks/${encodeURIComponent(t.id)}`, 'Link copied') },
          pr ? { label: 'Pull request link', icon: 'pr', run: () => copy(pr, 'Pull request link copied') } : null,
        ].filter(Boolean),
      });
      if (['inbox', 'queued', 'running', 'blocked'].includes(t.status)) items.push({ sep: true }, { label: 'Cancel task', icon: 'cancel', danger: true, run: () => act(`/api/tasks/${t.id}/cancel`, {}, 'Cancelled') });
    }
    const pEl = target.closest('[data-provider]');
    if (pEl) {
      if (items.length) items.push({ sep: true });
      const p = S && S.providers.find((x) => x.id === pEl.dataset.provider);
      if (p && p.health.status !== 'no-key' && p.health.status !== 'disabled') items.push({ label: 'Test now', icon: 'test', run: () => (pEl.querySelector('.test-now') ? pEl.querySelector('.test-now').click() : testProvider(p).catch((e) => toast(e.message, true))) });
      if (pEl.dataset.signup && p && p.missing.length) items.push({ label: 'Open API key page', icon: 'key', run: () => newTab(pEl.dataset.signup) });
      items.push({ label: 'Copy provider name', icon: 'tag', run: () => copy(pEl.dataset.pname || pEl.dataset.provider) });
    }
    if (!items.length || !sel) {
      if (items.length) items.push({ sep: true });
      if (S) items.push({ label: 'New task', icon: 'plus', hint: 'C', run: () => newTask() });
      if (S && !S.hosted) items.push({ label: 'Ask AI', icon: 'sparkle', hint: 'A', run: () => askToggle(true) });
      // The read-only hosted copy hides the header's pause button, so the menu leaves it out too.
      if (S && !S.hosted) items.push({ label: S.computer.paused ? 'Resume work' : 'Pause work', icon: S.computer.paused ? 'play' : 'pause', run: () => $('#pause')?.click() });
      items.push({ label: 'Go to', icon: 'goto', sub: navTabs().map(([k, label]) => ({ label, icon: k, current: view.name === k, run: () => (location.hash = `#${k}`) })) });
      const cur = currentTheme();
      items.push({
        label: 'Theme',
        icon: 'theme',
        sub: [
          { label: 'Switch light / dark', icon: 'contrast', run: () => $('#theme')?.click() },
          { sep: true },
          ...THEMES.map((th) => ({ label: th.name, icon: th.colors ? 'swatch' : 'computers', swatch: th.colors?.[1], checked: cur === th.id, run: () => applyTheme(th.id) })),
        ],
      });
      items.push({ sep: true }, { label: 'Reload', icon: 'reload', run: () => location.reload() });
    }
    return items;
  }

  function buildPanel(items, label) {
    const el = h('div', { class: 'ctxmenu', role: 'menu', 'aria-label': label, 'aria-orientation': 'vertical' });
    for (const it of items) {
      if (it.sep) { el.append(h('div', { class: 'ctx-sep', role: 'separator' })); continue; }
      const radio = typeof it.checked === 'boolean';
      const b = h('button', {
        class: `ctx-item${it.danger ? ' danger' : ''}${it.current || it.checked ? ' on' : ''}`,
        role: radio ? 'menuitemradio' : 'menuitem',
        type: 'button',
        tabindex: '-1',
        'aria-checked': radio ? String(it.checked) : null,
        'aria-current': it.current ? 'page' : null,
        'aria-haspopup': it.sub ? 'menu' : null,
        'aria-expanded': it.sub ? 'false' : null,
      });
      const ic = svg(it.icon, 'ctx-ico');
      if (it.swatch) ic.style.color = it.swatch;
      b.append(ic, h('span', { class: 'ctx-label' }, it.label));
      if (it.sub) b.append(svg('chevron', 'ctx-end'));
      else if (it.checked || it.current) b.append(svg('check', 'ctx-end'));
      else if (it.hint) b.append(h('kbd', { class: 'ctx-end ctx-kbd', 'aria-hidden': 'true' }, it.hint));
      b._item = it;
      b.addEventListener('click', () => {
        if (it.sub) return openSub(b, true);
        closeMenu(true);
        it.run();
      });
      b.addEventListener('mouseenter', () => {
        const level = levelOf(b);
        b.focus({ preventScroll: true });
        clearTimeout(hoverTimer);
        // A short delay lets the pointer cross other items on its way into an open submenu.
        if (it.sub) hoverTimer = setTimeout(() => openSub(b, false), 120);
        else if (stack.length > level + 1) hoverTimer = setTimeout(() => closeFrom(level), 220);
      });
      el.append(b);
    }
    // Reaching a submenu cancels the pending close that crossing its siblings scheduled.
    el.addEventListener('mouseenter', () => { if (levelOf(el) > 0) clearTimeout(hoverTimer); });
    return el;
  }

  function place(el, x, y, flipX) {
    el.style.visibility = 'hidden';
    document.body.append(el);
    // offsetWidth/Height ignore the open animation's scale, so the clamp uses the settled size.
    const r = { width: el.offsetWidth, height: el.offsetHeight };
    const left = x + r.width > innerWidth - 4 && flipX != null ? flipX - r.width : x;
    el.style.left = Math.max(4, Math.min(left, innerWidth - r.width - 4)) + 'px';
    el.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px';
    el.style.visibility = '';
  }

  function openSub(owner, focusFirst) {
    const level = levelOf(owner);
    if (level < 0) return;
    const already = stack[level + 1]?.owner === owner;
    if (!already) {
      closeFrom(level);
      const el = buildPanel(owner._item.sub, owner._item.label);
      el.classList.add('sub');
      const r = owner.getBoundingClientRect();
      place(el, r.right + 2, r.top - 5, r.left - 2);
      owner.setAttribute('aria-expanded', 'true');
      stack.push({ el, owner });
    }
    if (focusFirst) stack[level + 1].el.querySelector('.ctx-item')?.focus({ preventScroll: true });
  }

  function openMenu(x, y, items) {
    closeMenu();
    returnFocus = document.activeElement;
    const el = buildPanel(items, 'Context menu');
    stack.push({ el, owner: null });
    place(el, x, y);
    el.querySelector('.ctx-item')?.focus({ preventScroll: true });
  }

  document.addEventListener('contextmenu', (e) => {
    const t = e.target instanceof Element ? e.target : /** @type {Node} */ (e.target)?.parentElement;
    if (!t || t.closest('input,textarea,select,[contenteditable]')) return closeMenu();
    if (t.closest('a[href]') && String(getSelection() || '').trim()) return closeMenu();
    if (t.closest('.ctxmenu')) return e.preventDefault();
    e.preventDefault();
    openMenu(e.clientX, e.clientY, itemsFor(t));
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    let level = levelOf(document.activeElement);
    if (level < 0) level = stack.length - 1;
    const els = itemsIn(level);
    const i = els.indexOf(document.activeElement);
    const cur = els[i];
    const stop = () => (e.preventDefault(), e.stopPropagation());
    const go = (n) => (stop(), els[(n + els.length) % els.length]?.focus({ preventScroll: true }));
    const back = () => { stop(); const owner = stack[level].owner; closeFrom(level - 1); owner.focus({ preventScroll: true }); };
    if (e.key === 'Escape') level > 0 ? back() : (stop(), closeMenu(true));
    else if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i < 0 ? -1 : i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(-1);
    else if (e.key === 'ArrowRight') { stop(); if (cur?._item.sub) openSub(cur, true); }
    else if (e.key === 'ArrowLeft') { stop(); if (level > 0) back(); }
    else if (e.key === 'Tab') closeMenu();
    else if (e.key === 'Enter' || e.key === ' ') { if (cur) (stop(), cur.click()); }
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Type a letter to jump to the next item that starts with it.
      stop();
      const k = e.key.toLowerCase();
      const order = [...els.slice(i + 1), ...els.slice(0, i + 1)];
      order.find((b) => b._item.label.toLowerCase().startsWith(k))?.focus({ preventScroll: true });
    }
  }, true);
  document.addEventListener('mousedown', (e) => { if (isOpen() && !/** @type {Element} */ (e.target).closest?.('.ctxmenu')) closeMenu(); }, true);
  addEventListener('scroll', () => closeMenu(), true);
  addEventListener('resize', () => closeMenu());
  addEventListener('blur', () => closeMenu());
})();
