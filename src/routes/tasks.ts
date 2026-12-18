import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { askAssistant, type ChatTurn } from '../assistant.ts';
import { createGoal, stopGoal, intakeTask, type IntakeAnswer } from '../brain.ts';
import { HttpError, json, type Route } from '../http.ts';
import { noPrReason, openPr } from '../openpr.ts';
import { draftPrText } from '../prtext.ts';
import { taskDiff } from '../taskdiff.ts';
import { now, oneLine, which } from '../util.ts';
import type { ServerCtx } from './context.ts';

// Longest task description accepted; the dialog's textarea uses the same number (ui/dialogs/new-task.js).
const MAX_PROMPT = 20000;

// Tasks, goals, ideas and the inbox.
/** Tasks whose pull request is being opened right now (push + gh pr create take seconds). */
const openingPr = new Set<string>();

export function taskRoutes(s: ServerCtx): Route[] {
  const { r, cfg, store, need, push } = s;
  // Two identical requests this close together are one click sent twice, not two tasks wanted.
  const TWIN_MS = 10_000;
  const recentTwin = (repo: string, prompt: string) => r.store.state.tasks.find((t) => t.repo === repo && t.prompt === prompt.trim() && t.key.startsWith('manual:') && now() - t.created < TWIN_MS);
  return [
    {
      method: 'GET',
      path: /^\/api\/tasks\/([^/]+)\/log$/,
      handle: ({ res, params, url }) => {
        const t = need(params[0]!);
        const n = t.attempts.at(-1)?.n ?? 1;
        const readLog = (attempt: number) => {
          const f = join(cfg.home, 'runs', `${t.id}-${attempt}.log`);
          return existsSync(f) ? readFileSync(f, 'utf8') : '';
        };
        if (url.searchParams.get('full') === '1') {
          const { id, repo, title, prompt, status, attempts, updated, note, merged } = t;
          const task = { id, repo, title, prompt, status, attempts, updated, note, merged, retryable: r.retryable(t) };
          // The newest 200 kB of each attempt: enough to read, and a runaway log cannot make every poll megabytes.
          const logs = (attempts.length ? attempts.map((a) => a.n) : [n]).map((attempt) => ({ attempt, text: readLog(attempt).slice(-200_000) }));
          return json(res, 200, { task, logs });
        }
        json(res, 200, { attempt: n, text: readLog(n).slice(-30_000) });
      },
    },
    // The change the task delivered, per file, read from its branch. No branch or no change is an empty answer with a reason.
    {
      method: 'GET',
      path: /^\/api\/tasks\/([^/]+)\/diff$/,
      handle: async ({ res, params }) => {
        const t = need(params[0]!);
        json(res, 200, await taskDiff(r.repos.find((x) => x.name === t.repo), t));
      },
    },
    // A pull request title and description drafted from the request and the change. Nothing is pushed or opened.
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/pr-text$/,
      handle: async ({ res, params }) => {
        const t = need(params[0]!);
        try {
          json(res, 200, await draftPrText(r.registry, r.repos.find((x) => x.name === t.repo), t, AbortSignal.timeout(60_000)));
        } catch (e) {
          throw new HttpError(502, 'draft_failed', `could not write the pull request text: ${oneLine(String((e as Error).message), 200)}`);
        }
      },
    },
    // Pushes the delivered branch and opens the pull request. Only a person's click calls this.
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/open-pr$/,
      handle: async ({ res, params, body: b }) => {
        const t = need(params[0]!);
        const repo = r.repos.find((x) => x.name === t.repo);
        const why = noPrReason(repo, t, !!which('gh'));
        if (why) throw new HttpError(409, 'no_pr', why);
        // A second click while gh is still pushing would try to open the same pull request again and fail.
        if (openingPr.has(t.id)) throw new HttpError(409, 'pr_in_progress', 'the pull request is already being opened');
        const title = String(b.title ?? '').trim() || t.title;
        let url: string;
        openingPr.add(t.id);
        try {
          ({ url } = await openPr(repo!, t, title, String(b.body ?? '')));
        } catch (e) {
          throw new HttpError(502, 'pr_failed', oneLine(String((e as Error).message), 300));
        } finally {
          openingPr.delete(t.id);
        }
        store.mutate(() => {
          const a = t.attempts.at(-1)!;
          a.prUrl = url;
          a.delivered = 'pr';
        });
        push();
        json(res, 200, { url });
      },
    },
    {
      method: 'POST',
      path: '/api/tasks',
      handle: ({ res, body: b }) => {
        const prio = Number(b.priority ?? 2);
        // User mistakes get their own codes, so a client can tell them from a server fault (they all came back as "error").
        if (!r.repos.some((x) => x.name === String(b.repo ?? ''))) throw new HttpError(400, 'unknown_repo', `unknown repo "${String(b.repo ?? '')}"`);
        if (!String(b.prompt ?? '').trim()) throw new HttpError(400, 'empty_prompt', 'the task needs a description');
        // Same cap as the dialog's textarea (ui/dialogs/new-task.js MAX_PROMPT): a pasted log is not a task.
        if (String(b.prompt ?? '').length > MAX_PROMPT) throw new HttpError(400, 'too_long', `the description is longer than ${MAX_PROMPT} characters`);
        if (b.engine && !r.engines.has(String(b.engine))) throw new HttpError(400, 'unknown_engine', `unknown engine "${String(b.engine)}"`);
        // `inbox` waits for your approval; an `insight:` key (autobots insights --propose) is never proposed twice.
        const key = typeof b.key === 'string' && /^insight:/.test(b.key) ? b.key.slice(0, 200) : undefined;
        // A double click, or a retry after a slow answer, sends the same task twice: give back the one just made.
        const twin = key ? undefined : recentTwin(String(b.repo ?? ''), String(b.prompt ?? ''));
        if (twin) return json(res, 200, { id: twin.id, duplicate: true });
        const t = r.add({ repo: String(b.repo ?? ''), prompt: String(b.prompt ?? ''), priority: ([1, 2, 3].includes(prio) ? prio : 2) as 1 | 2 | 3, ...(b.engine ? { engine: String(b.engine) } : {}), ...(b.inbox === true ? { status: 'inbox' as const } : {}), ...(key ? { key } : {}) });
        void r.tick();
        json(res, 201, { id: t?.id });
      },
    },
    {
      method: 'POST',
      path: '/api/intake',
      handle: async ({ res, body: b }) => {
        const repo = String(b.repo ?? '');
        if (!r.repos.some((x) => x.name === repo)) throw new HttpError(404, 'not_found', `no project named "${repo}"`);
        // Same cap as a task: the text goes into a model prompt and then into the task.
        if (String(b.text ?? '').length > MAX_PROMPT) throw new HttpError(400, 'too_long', `the description is longer than ${MAX_PROMPT} characters`);
        const answers = (Array.isArray(b.answers) ? b.answers : []).filter((x): x is IntakeAnswer => !!x && typeof x.q === 'string' && typeof x.a === 'string');
        let out;
        try {
          out = await intakeTask(r, { repo, text: String(b.text ?? ''), answers, skip: b.skip === true }, AbortSignal.timeout(60_000));
        } catch (e) {
          throw new HttpError(400, 'bad_request', oneLine(String((e as Error).message), 200));
        }
        if ('id' in out) void r.tick();
        json(res, 'id' in out ? 201 : 200, out);
      },
    },
    {
      method: 'POST',
      path: '/api/goals',
      handle: ({ res, body: b }) => {
        const text = String(b.text ?? '');
        // Same cap as a task: the goal goes into one planning prompt per project.
        if (text.length > MAX_PROMPT) throw new HttpError(400, 'too_long', `the goal is longer than ${MAX_PROMPT} characters`);
        // The same goal sent twice in a few seconds would plan every project twice (one model call each).
        const twin = r.store.state.goals.find((g) => g.text === text.trim() && now() - g.created < TWIN_MS);
        if (twin) return json(res, 200, { id: twin.id, duplicate: true });
        const g = createGoal(r, text);
        json(res, 201, { id: g.id });
      },
    },
    {
      method: 'POST',
      path: /^\/api\/goals\/([^/]+)\/stop$/,
      // Stop planning a goal that fans out to many projects: the ones not decided yet are skipped.
      handle: ({ res, params: [id] }) => {
        if (!r.store.state.goals.some((g) => g.id === id)) throw new HttpError(404, 'no_goal', `no goal "${id}"`);
        if (!stopGoal(id!)) throw new HttpError(409, 'not_planning', 'this goal is not being planned any more');
        json(res, 200, { ok: true });
      },
    },
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/(approve|cancel|retry)$/,
      handle: ({ res, params: [id, action] }) => {
        const t = need(id!);
        // A click on a button the page has not repainted yet must not get a green "Approved" or "Cancelled" for nothing.
        if (action === 'approve') {
          if (t.status !== 'inbox') throw new HttpError(409, 'not_approvable', `this task is ${t.status}; only tasks waiting for approval can be approved`);
          r.approve(t);
        } else if (action === 'cancel') {
          if (!['inbox', 'queued', 'running', 'blocked'].includes(t.status)) throw new HttpError(409, 'not_cancellable', `this task is already ${t.status}`);
          r.cancel(t);
        }
        else {
          if (!r.retryable(t)) throw new HttpError(409, 'not_retryable', r.ideaOf(t)?.vetoed ? 'you vetoed the idea this task came from; restore the idea on the Ideas tab first' : r.repos.some((x) => x.name === t.repo) ? `this task is ${t.status}; only blocked or cancelled tasks can be retried` : `${t.repo} is no longer on disk or is ignored, so its tasks cannot be retried`);
          r.retry(t);
        }
        json(res, 200, { ok: true });
      },
    },
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/(merge|deploy)$/,
      handle: ({ res, params: [id, action] }) => {
        const t = need(id!);
        if (action === 'deploy') {
          try {
            r.redeploy(t);
          } catch (e) {
            throw new HttpError(409, 'not_deployable', String((e as Error).message));
          }
          push();
          return json(res, 202, { ok: true });
        }
        if (!r.mergeable(t)) throw new HttpError(409, 'not_mergeable', t.merged ? 'this task is already merged' : `this task is ${t.status} with nothing waiting on a branch or pull request`);
        // Merging rebases and re-runs the checks, which can take minutes: answer now, report through the state stream.
        void r.merge(t);
        push();
        json(res, 202, { ok: true });
      },
    },
    // An AI (or you) fixed the task outside autobots, from a copied prompt. Look for the commit or pull request carrying
    // "Autobots-Task: <id>" now, run the repo's checks on it and close the task. Answers at once; the result arrives with the state.
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/done$/,
      handle: ({ res, url, params, body: b }) => {
        const t = need(params[0]!);
        if (t.status === 'running') throw new HttpError(409, 'running', 'autobots is working on this task right now; report it again once that attempt ends');
        // The commit may come in the body or the query string (?commit=<sha>), which is easier to type in any shell.
        const given = String(b.commit ?? url.searchParams.get('commit') ?? '').trim();
        const commit = /^[\w./-]{4,200}$/.test(given) && !given.startsWith('-') ? given : undefined;
        const note = String(b.note ?? url.searchParams.get('note') ?? '').trim();
        void r.reportDone(t, { ...(commit ? { commit } : {}), ...(note ? { note } : {}) }).then(() => push(), (e) => (r.log.add('warn', `could not check the reported fix: ${String((e as Error)?.message ?? e)}`, t.id), push()));
        push();
        json(res, 202, { ok: true, task: t.id, message: `autobots is looking for the fix of "${t.title}" and will run the repo's checks on it` });
      },
    },
    {
      method: 'POST',
      path: /^\/api\/ideas\/([^/]+)\/(veto|restore)$/,
      handle: ({ res, params: [id, action] }) => {
        const idea = store.state.ideas.find((i) => i.id === id);
        if (!idea) throw new HttpError(404, 'no_idea', `no idea with id "${id}"`);
        if (action === 'veto') {
          if (idea.vetoed) throw new HttpError(409, 'already_vetoed', 'this idea is already vetoed');
          const task = r.vetoIdea(idea);
          push();
          return json(res, 200, { ok: true, vetoed: idea.vetoed, task });
        }
        if (!idea.vetoed) throw new HttpError(409, 'not_vetoed', 'this idea is not vetoed');
        const task = r.restoreIdea(idea);
        push();
        json(res, 200, { ok: true, task });
      },
    },
    {
      method: 'POST',
      path: '/api/inbox/approve',
      handle: ({ res, body: b }) => {
        const repo = b.repo ? String(b.repo) : '';
        let n = 0;
        for (const t of store.state.tasks) if (t.status === 'inbox' && (!repo || t.repo === repo)) (r.approve(t), n++);
        void r.tick();
        push();
        json(res, 200, { ok: true, approved: n });
      },
    },
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/priority$/,
      handle: ({ res, params, body: b }) => {
        const t = need(params[0]!);
        const priority = Number(b.priority);
        if (![1, 2, 3].includes(priority)) throw new HttpError(400, 'bad_priority', 'priority must be 1 (high), 2 (normal) or 3 (low)');
        if (!r.setPriority(t, priority as 1 | 2 | 3)) throw new HttpError(409, 'not_open', `this task is ${t.status}, so its priority cannot change`);
        push();
        json(res, 200, { ok: true, priority });
      },
    },
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/chat$/,
      handle: async ({ res, params, body: b }) => {
        const t = need(params[0]!);
        const turns = (Array.isArray(b.messages) ? b.messages : []).filter((x): x is ChatTurn => !!x && (x.role === 'user' || x.role === 'assistant') && typeof x.content === 'string');
        try {
          json(res, 200, await askAssistant(r, t, turns, AbortSignal.timeout(60_000)));
        } catch (e) {
          if (e instanceof HttpError) throw e;
          const msg = String((e as Error).message);
          throw new HttpError(/^say what/.test(msg) ? 400 : 502, 'assistant_failed', /^say what/.test(msg) ? msg : `the assistant could not answer. ${oneLine(msg, 400)}`);
        }
      },
    },
    {
      method: 'POST',
      path: /^\/api\/tasks\/([^/]+)\/apply$/,
      handle: async ({ res, params, body: b }) => {
        const t = need(params[0]!);
        const type = String(b.type ?? '');
        const value = String(b.value ?? '');
        const retryable = r.retryable(t);
        if (type === 'retry_with_engine' && t.status === 'queued') {
          // A queued task whose engine keeps failing ("Retrying") moves to another engine for its next turn.
          if (!r.engines.has(value)) throw new HttpError(400, 'bad_action', `unknown engine "${value}"`);
          r.useEngine(t, value);
        } else if (type === 'retry_with_prompt' || type === 'retry_with_engine' || type === 'retry') {
          if (!retryable) throw new HttpError(409, 'not_retryable', `this task is ${t.status}, so it cannot be retried`);
          if (type === 'retry_with_prompt' && !String(b.prompt ?? '').trim()) throw new HttpError(400, 'bad_action', 'the new request is empty');
          if (type === 'retry_with_prompt' && String(b.prompt).length > MAX_PROMPT) throw new HttpError(400, 'too_long', `the new request is longer than ${MAX_PROMPT} characters`);
          if (type === 'retry_with_engine' && !r.engines.has(value)) throw new HttpError(400, 'bad_action', `unknown engine "${value}"`);
          r.retryWith(t, { ...(type === 'retry_with_prompt' ? { prompt: String(b.prompt) } : {}), ...(type === 'retry_with_engine' ? { engine: value } : {}) });
        } else if (type === 'approve') {
          // Same checks as the approve and cancel routes: a stale page must not get "ok" for nothing.
          if (t.status !== 'inbox') throw new HttpError(409, 'not_approvable', `this task is ${t.status}; only tasks waiting for approval can be approved`);
          r.approve(t);
        } else if (type === 'cancel') {
          if (!['inbox', 'queued', 'running', 'blocked'].includes(t.status)) throw new HttpError(409, 'not_cancellable', `this task is already ${t.status}`);
          r.cancel(t);
        }
        else if (type === 'probe_provider') {
          if (!r.registry.list().some((x) => x.id === value)) throw new HttpError(404, 'no_such_provider', `no provider "${value}"`);
          await r.registry.probe(value);
        }
        else if (type === 'resume_runner') {
          store.mutate((st) => void (st.paused = false));
          void r.tick();
        } else throw new HttpError(400, 'bad_action', `unknown action "${type}"`);
        push();
        json(res, 200, { ok: true });
      },
    },
  ];
}
