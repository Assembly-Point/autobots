// @ts-check
import { taskAction } from '../components.js'; // used in a click handler only, so the import cycle is harmless
import { api } from '../lib/api.js';
import { copyText } from '../lib/clipboard.js';
import { skeleton } from '../lib/skeleton.js';
import { when } from '../lib/format.js';
import { h, relabel } from '../lib/dom.js';
import { openTask, setDetailUrl } from '../panels/drawer.js';
import { S, STATUS, askLine, mergeFailed, retryingTask, task as taskOf } from '../state.js';

/**
 * What a delivered task produced, for someone reviewing it: where it landed, how big it is, whether the checks passed,
 * and its screenshot. The diff itself stays in the task panel; "See the changes" opens it there.
 * @param {any} t @param {() => void} review
 */
export function resultBlock(t, review) {
  if (t.status !== 'delivered') return null;
  const last = t.attempts?.findLast?.((a) => a.outcome === 'delivered') || t.attempts?.at(-1);
  const pr = last?.prUrl ? h('a', { href: last.prUrl, target: '_blank', rel: 'noreferrer' }, h('span', null, 'Pull request'), ' #' + (last.prUrl.match(/\/pull\/(\d+)/)?.[1] || '')) : null;
  const where = t.merged
    ? [h('span', { class: 's-delivered' }, `Merged into ${t.merged.branch}`), t.merged.commit ? [' · ', h('span', { class: 'mono' }, t.merged.commit.slice(0, 7))] : null, t.merged.at ? [' · ', when(t.merged.at)] : null]
    : pr || (last?.branch ? [h('span', null, 'Not merged yet'), ' · ', h('span', { class: 'mono' }, last.branch)] : null);
  const size = last?.files ? `${last.files} file${last.files > 1 ? 's' : ''} changed` : null;
  const checks = last?.verified === true ? h('span', { class: 's-delivered' }, 'Checks passed') : last?.verified === false ? h('span', { class: 's-blocked' }, 'Checks failed') : h('span', { class: 'muted' }, 'Not verified: this repo has no checks');
  const facts = [where, size, checks].filter(Boolean);
  const shot = t.evidence?.length ? h('a', { class: 'task-detail-shot', href: `evidence/${t.evidence.at(-1)}`, target: '_blank', rel: 'noreferrer' }, h('img', { src: `evidence/${t.evidence.at(-1)}`, alt: 'Result screenshot', loading: 'lazy' })) : null;
  return h('section', { class: 'task-detail-result', 'aria-labelledby': 'task-detail-result-h' },
    h('h4', { id: 'task-detail-result-h' }, 'Result'),
    h('p', { class: 'meta' }, h('span', null, facts.flatMap((f, i) => (i ? [' · ', f] : [f])))), // one span: .meta is a flex row with gaps
    shot,
    h('div', { class: 'dlg-acts' },
      S.hosted ? null : h('button', { class: 'btn primary', type: 'button', onclick: review }, 'See the changes'),
      pr && !t.merged ? h('a', { class: 'btn', href: last.prUrl, target: '_blank', rel: 'noreferrer' }, 'Open PR') : null));
}

/** For a task still to run: where its change will go, from the project's delivery mode as it is now. */
export function planLine(t) {
  if (!['inbox', 'queued', 'running'].includes(t.status)) return null;
  const r = S.repos?.find((x) => x.name === t.repo);
  if (!r) return null;
  const text = r.deliver === 'merge' ? `When it finishes: merged into ${r.defaultBranch} once its checks pass, otherwise kept on a branch.`
    : r.deliver === 'pr' ? 'When it finishes: a pull request is opened for you to review.'
    : 'When it finishes: the change waits on its own branch for you to merge.';
  return h('p', { class: 'meta task-detail-plan' }, text);
}

function timeline(task) {
  const attempt = task.attempts.at(-1);
  const finished = ['delivered', 'blocked', 'cancelled'].includes(task.status);
  const end = { delivered: 'Completed', blocked: 'Failed', cancelled: 'Cancelled' }[task.status] || 'Completed / Failed';
  const steps = [
    ['Queued', task.status === 'queued', null],
    ['Running', task.status === 'running', attempt?.startedAt],
    [end, finished, finished ? (task.status === 'delivered' || task.status === 'cancelled' ? task.updated : attempt?.endedAt ?? task.updated) : null],
  ];
  return steps.map(([label, current, at]) => h('li', { 'aria-current': current ? 'step' : null },
    label, at ? h('small', null, new Date(at).toLocaleString()) : null));
}

/** @param {any} initial @param {HTMLElement} [row] */
export function openTaskDetail(initial, row) {
  const id = initial.id;
  const path = `/api/tasks/${encodeURIComponent(id)}`;
  const readOnly = S.hosted;
  const dialog = h('dialog', { class: 'dlg task-detail', 'aria-labelledby': 'task-detail-title' });
  const prompt = h('pre', { class: 'task-detail-prompt' });
  const status = h('p', { class: 'meta' });
  const steps = h('ol', { class: 'task-detail-steps' });
  const notice = h('p', { class: 'meta', role: 'status' }, 'Loading task details…');
  // The log area shows its shape until the first read lands, then the text replaces it in place.
  const logs = h('pre', { class: 'log mono task-detail-logs', tabindex: '0', 'aria-label': 'Task logs' }, readOnly ? null : skeleton('log', { label: 'Loading task details…', count: 6 }));
  const follow = h('input', { type: 'checkbox', checked: true });
  follow.onchange = () => { if (follow.checked) logs.scrollTop = logs.scrollHeight; };
  let task = initial;
  let logText = '';
  let timer = 0;
  let retrying = false;
  let retryVersion = 0;

  // Usable at once for a task that looks retryable; the first log read then gives the server's answer.
  const retry = h('button', { class: 'btn', type: 'button', disabled: S.hosted || !['blocked', 'cancelled'].includes(initial.status), onclick: async () => {
    retrying = retry.disabled = true;
    try {
      await api(`${path}/retry`, {});
      retryVersion++;
      if (dialog.open) notice.textContent = 'Queued again.';
      // Back to the quick pace at once: the task is live again.
      clearTimeout(timer);
      if (dialog.open) timer = setTimeout(refresh, 300);
    } catch (e) {
      if (dialog.open) {
        retry.disabled = !task.retryable;
        notice.textContent = e.message;
      }
    } finally {
      retrying = false;
    }
  } }, 'Retry');
  // Cancel lives here too: someone reading why a task is stuck should not have to go back to the row to stop it.
  // The toast offers Undo for a queued task, as on the row.
  const cancel = h('button', { class: 'btn danger', type: 'button', onclick: async () => {
    cancel.disabled = true;
    const t = taskOf(id) || task;
    const was = t.status;
    await taskAction(t, 'cancel', 'Cancelled');
    // taskAction puts the status back when the runner refused: then stay, so the reason stays readable.
    if (t.status === was) cancel.disabled = false;
    else if (dialog.open) dialog.close();
  } }, 'Cancel task');
  // A task waiting for approval is opened to decide on it: approving belongs here, next to Cancel.
  const approve = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    approve.disabled = true;
    try {
      await api(`/api/tasks/${encodeURIComponent(id)}/approve`, {});
      if (dialog.open) notice.textContent = 'Approved: it is in the queue.';
      clearTimeout(timer);
      if (dialog.open) timer = setTimeout(refresh, 300);
    } catch (e) {
      approve.disabled = false;
      if (dialog.open) notice.textContent = e.message;
    }
  } }, 'Approve');
  const download = h('button', { class: 'btn', type: 'button', disabled: true, onclick: () => {
    const { prompt, retryable, ...result } = task;
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2) + '\n'], { type: 'application/json' }));
    h('a', { href: url, download: `${id}-result.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } }, 'Download result');
  const copy = h('button', { class: 'btn', type: 'button', onclick: async () => {
    relabel(copy, await copyText(`autobots logs ${id}`) ? 'Copied CLI command' : 'Copy failed');
  } }, 'Copy CLI command');
  const close = h('button', { class: 'btn', type: 'button', autofocus: true, onclick: () => dialog.close() }, 'Close');
  // Filled for a delivered task, and refreshed with it: a merge from the panel changes where it landed.
  const result = h('div');
  const review = () => { dialog.close(); openTask(id, { fold: 'changes' }); };
  dialog.append(
    h('div', { class: 'dlg-head' }, h('h3', { id: 'task-detail-title' }, initial.title), h('span', { class: 'grow' }), close),
    h('p', { class: 'meta' }, h('span', { class: 'mono' }, id), h('span', null, initial.repo)),
    result,
    h('h4', null, 'Prompt'), prompt,
    h('h4', null, 'Status timeline'), status, steps,
    h('div', { class: 'dlg-head' }, h('h4', null, 'Logs'), h('label', null, follow, ' Auto-scroll')),
    logs, notice,
    h('div', { class: 'dlg-acts' }, readOnly ? null : approve, retry, readOnly ? null : cancel, download, copy,
      readOnly ? null : h('button', { class: 'btn', type: 'button', onclick: () => { dialog.close(); openTask(id); } }, 'Open task panel')),
  );
  dialog.addEventListener('close', () => {
    clearTimeout(timer);
    dialog.remove();
    setDetailUrl(null);
    // Opened from a menu there is no row: fall back to the task's row in the list, if it is shown.
    const target = row?.isConnected ? row : /** @type {HTMLElement | null} */ (document.querySelector(`.row[data-task="${CSS.escape(id)}"][tabindex]`));
    // Closed by "See the changes" or "Open task panel": the panel now holds focus, so leave it there.
    if (!document.getElementById('drawer')?.classList.contains('on')) target?.focus({ preventScroll: true });
  });
  document.body.append(dialog);
  dialog.showModal();
  setDetailUrl(id);

  function showTask() {
    prompt.textContent = task.prompt || 'No prompt available.';
    // Retry only means something once a task has stopped; Cancel only while it can still run.
    const st = (taskOf(id) || task).status;
    retry.hidden = !['blocked', 'cancelled'].includes(st);
    approve.hidden = st !== 'inbox';
    cancel.hidden = !!S.hosted || !['queued', 'running', 'blocked', 'inbox'].includes(st);
    // The status alone ("Blocked") does not say what to do: give the reason here too, as the row and the panel do.
    const now = taskOf(id) || task;
    const lastWhy = now.note || now.attempts?.at(-1)?.reason;
    const why = retryingTask(now) && lastWhy ? h('span', null, lastWhy) : now.status === 'blocked' && now.ask ? [h('b', null, askLine(now)), '. ', h('span', null, now.ask.why)] : mergeFailed(now) || (now.status === 'blocked' && now.note) ? h('span', null, now.note) : null;
    // replaceChildren writes a null child as the text "null", so leave it out.
    status.replaceChildren(...[h('span', null, STATUS[now.status] || now.status), why ? h('span', { class: 's-blocked task-detail-why' }, why) : null].filter(Boolean));
    steps.replaceChildren(...timeline(task));
    const res = resultBlock(now, review) || planLine(now);
    result.replaceChildren(...(res ? [res] : []));
  }
  showTask();
  if (readOnly) {
    notice.textContent = 'Open the dashboard on the owning computer to view logs and download the result.';
    return;
  }

  async function refresh() {
    const version = retryVersion;
    try {
      const detail = await api(`${path}/log?full=1`);
      if (!dialog.open || version !== retryVersion) return;
      task = detail.task;
      showTask();
      retry.disabled = retrying || !task.retryable;
      download.disabled = !['delivered', 'blocked', 'cancelled'].includes(task.status);
      const text = detail.logs.filter((entry) => entry.text).map(({ attempt, text }) =>
        `Attempt ${attempt}\n${text.replace(/\x01\d+\x02|\x1b\[[0-9;?]*[ -/]*[@-~]/g, '')}`).join('\n\n') || 'No output yet.';
      if (text !== logText) {
        const scrollTop = logs.scrollTop;
        logs.textContent = logText = text;
        logs.scrollTop = follow.checked ? logs.scrollHeight : scrollTop;
      }
      // Say why Retry is off when the task looks like it could be retried.
      notice.textContent = !task.retryable && ['blocked', 'cancelled'].includes(task.status) ? 'Retry is off: this task\'s project is no longer on disk, or you vetoed the idea it came from.' : '';
    } catch (e) {
      if (dialog.open) notice.textContent = `Could not load task details (${e.message}). Retrying…`;
    } finally {
      // A finished task rarely changes: read it again now and then, not every 2 s (each read sends every attempt's log).
      clearTimeout(timer);
      if (dialog.open) timer = setTimeout(refresh, ['delivered', 'blocked', 'cancelled'].includes(task.status) ? 15000 : 2000);
    }
  }
  void refresh();
}
