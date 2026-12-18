import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findingsOf, fromDisk, fromLive, type LiveState } from './commandcenter.ts';
import { opsTools, type OpsEnv } from './opstools.ts';

/**
 * `autobots selftest`: start a throwaway autobots (its own data folder, one empty git project, its own port, paused)
 * as a child process, drive it through its API like the CLI and an agent would, stop it, and check that what it
 * saved survives the stop. It never reads or writes your real data folder, never runs a task, and cleans up after.
 */

export interface Check {
  name: string;
  ok: boolean;
  detail?: string;
  ms: number;
}

const PROJECT_ROOT = new URL('..', import.meta.url);

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const a = s.address();
      s.close(() => (typeof a === 'object' && a ? resolve(a.port) : reject(new Error('no port'))));
    });
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Everything the sandbox needs, nothing it could leak through: no publishing, no webhook, no notifications. */
export function sandboxFiles(root: string, port: number) {
  const home = join(root, 'home');
  const roots = join(root, 'projects');
  const repo = join(roots, 'selftest-project');
  const config = { roots: [roots], port, host: '127.0.0.1', ci: false, autoqueue: false, orchestrator: false, outsideFixes: false, codeIndex: false, name: 'selftest', onboarding: { done: true, at: new Date(0).toISOString() } };
  // Paused from the first tick, so a task added here is only ever queued, never run.
  const state = { v: 1, tasks: [], goals: [], ideas: [], paused: true, scouting: false, scoutedAt: {}, seen: {}, engineHold: {}, engineFails: {} };
  return { home, roots, repo, config, state };
}

export async function selftest(o: { log?: (c: Check) => void; keep?: boolean; timeoutMs?: number } = {}): Promise<{ ok: boolean; checks: Check[]; ms: number }> {
  const t0 = Date.now();
  const checks: Check[] = [];
  const root = mkdtempSync(join(tmpdir(), 'ab-selftest-'));
  const port = await freePort();
  const sb = sandboxFiles(root, port);
  let child: ChildProcess | undefined;
  let output = '';

  const check = async (name: string, fn: () => Promise<string | void> | string | void) => {
    const s = Date.now();
    let c: Check;
    try {
      const detail = await fn();
      c = { name, ok: true, ms: Date.now() - s, ...(detail ? { detail } : {}) };
    } catch (e) {
      c = { name, ok: false, ms: Date.now() - s, detail: (e as Error).message };
    }
    checks.push(c);
    o.log?.(c);
    return c.ok;
  };

  const base = `http://127.0.0.1:${port}`;
  const call = async (path: string, body?: unknown) => {
    const r = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', 'x-autobots': '1' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15_000) });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown> & { error?: { message?: string } };
    if (!r.ok) throw new Error(`${path}: ${j.error?.message ?? `HTTP ${r.status}`}`);
    return j;
  };
  const env: OpsEnv = { snapshot: async () => fromLive((await call('/api/state')) as unknown as LiveState, 5000), post: (p, b) => call(p, b ?? {}) };

  try {
    await check('sandbox: data folder and one git project', () => {
      mkdirSync(sb.home, { recursive: true });
      mkdirSync(sb.repo, { recursive: true });
      writeFileSync(join(sb.home, 'config.json'), JSON.stringify(sb.config, null, 2));
      writeFileSync(join(sb.home, 'state.json'), JSON.stringify(sb.state));
      const git = (...a: string[]) => execFileSync('git', a, { cwd: sb.repo, stdio: 'ignore', timeout: 15_000 });
      git('init', '-q');
      writeFileSync(join(sb.repo, 'README.md'), '# selftest\n');
      git('add', 'README.md');
      git('-c', 'user.name=autobots', '-c', 'user.email=selftest@localhost', 'commit', '-q', '-m', 'init');
      return root;
    });

    const started = await check('server starts and answers /api/health', async () => {
      child = spawn(process.execPath, ['--no-warnings', 'src/cli.ts', 'up', '--home', sb.home, '--port', String(port)], {
        cwd: PROJECT_ROOT,
        env: { ...process.env, AUTOBOTS_HOME: sb.home, AUTOBOTS_ROOTS: sb.roots, AUTOBOTS_PUBLISH_URL: '', AUTOBOTS_PUBLISH_TOKEN: '', AUTOBOTS_NOTIFY_WEBHOOK: '', AUTOBOTS_TOKEN: '', NOTIFY: 'off' },
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      });
      child.stdout?.on('data', (b: Buffer) => (output += b.toString()));
      child.stderr?.on('data', (b: Buffer) => (output += b.toString()));
      const until = Date.now() + (o.timeoutMs ?? 60_000);
      while (Date.now() < until) {
        if (child.exitCode !== null) throw new Error(`the server exited with code ${child.exitCode}: ${output.trim().split('\n').slice(-3).join(' | ')}`);
        try {
          const h = await call('/api/health');
          if (h.status === 'ok') return `version ${String(h.version)}, port ${port}`;
        } catch {
          /* not up yet */
        }
        await sleep(300);
      }
      throw new Error('no answer within the time limit');
    });

    if (started) {
      await check('the scheduler loop ticks', async () => {
        const first = ((await call('/api/summary')) as { tickAt: number }).tickAt;
        const until = Date.now() + 20_000;
        while (Date.now() < until) {
          await sleep(1000);
          const now = ((await call('/api/summary')) as { tickAt: number }).tickAt;
          if (now && now !== first) return `ticked ${Math.round((now - (first || now)) / 1000)} s apart`;
        }
        throw new Error('tickAt did not move in 20 s');
      });
      await check('the project is found', async () => {
        const until = Date.now() + 20_000;
        while (Date.now() < until) {
          const s = (await call('/api/state')) as { repos: { name: string }[] };
          if (s.repos.some((r) => r.name === 'selftest-project')) return;
          await sleep(500);
        }
        throw new Error('selftest-project is not in /api/state repos');
      });
      let id = '';
      await check('a task is queued and stays queued while paused', async () => {
        id = String(((await call('/api/tasks', { repo: 'selftest-project', prompt: 'selftest: add a line to README.md' })) as { id: string }).id);
        await sleep(1500);
        const t = ((await call('/api/state')) as unknown as LiveState).tasks.find((x) => x.id === id);
        if (t?.status !== 'queued') throw new Error(`task ${id} is ${t?.status ?? 'missing'}`);
        return id;
      });
      await check('status: alive, paused, nothing critical', async () => {
        const fs = findingsOf(await env.snapshot());
        const crit = fs.filter((f) => f.level === 'crit' && f.kind !== 'no-engine');
        if (crit.length) throw new Error(crit.map((f) => f.text).join('; '));
        if (!fs.some((f) => f.kind === 'paused')) throw new Error('the paused runner was not reported');
        return `${fs.length} finding${fs.length === 1 ? '' : 's'}`;
      });
      await check('ops MCP tools answer', async () => {
        const tools = Object.fromEntries(opsTools(env).map((t) => [t.name, t]));
        const q = String(await tools.autobots_queue!.run({}));
        if (!q.includes(id)) throw new Error('the queue tool does not list the task');
        String(await tools.autobots_insights!.run({}));
        return `${Object.keys(tools).length} tools`;
      });
      await check('a task can be cancelled', async () => {
        await call(`/api/tasks/${id}/cancel`, {});
        const t = ((await call('/api/state')) as unknown as LiveState).tasks.find((x) => x.id === id);
        if (t?.status !== 'cancelled') throw new Error(`task is ${t?.status}`);
      });
    }

    if (child) {
      await check('server stops cleanly', async () => {
        const c = child!;
        if (c.exitCode !== null) throw new Error(`it had already exited (code ${c.exitCode})`);
        const gone = new Promise<number | null>((r) => c.once('exit', (code) => r(code)));
        // SIGTERM runs the same shutdown as Ctrl+C (finish the state write). Windows has no signals and kill is hard,
        // so wait for the debounced state write to land first. A fixed wait was flaky on CI: a save that hits a locked
        // file retries a second later, so watch the file itself (up to 10 s).
        if (process.platform === 'win32') {
          for (let end = Date.now() + 10_000; Date.now() < end; await sleep(200)) {
            if (fromDisk(sb.home, Date.now(), 5000).tasks.find((x) => x.repo === 'selftest-project')?.status === 'cancelled') break;
          }
        }
        c.kill('SIGTERM');
        const code = await Promise.race([gone, sleep(15_000).then(() => 'timeout' as const)]);
        if (code === 'timeout') {
          c.kill('SIGKILL');
          throw new Error('still running 15 s after SIGTERM');
        }
        if (process.platform !== 'win32' && code !== 0) throw new Error(`exit code ${code}`);
      });
      if (started) {
        await check('the saved state survives the stop', () => {
          const s = fromDisk(sb.home, Date.now(), 5000);
          const t = s.tasks.find((x) => x.repo === 'selftest-project');
          if (!t) throw new Error('the task is not in state.json');
          if (t.status !== 'cancelled') throw new Error(`saved as ${t.status}, expected cancelled`);
          if (!findingsOf(s).some((f) => f.kind === 'orchestrator-down')) throw new Error('status does not see the server as down');
        });
      }
    }
  } finally {
    if (child && child.exitCode === null) child.kill('SIGKILL');
    if (!o.keep) {
      try {
        rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch {
        /* a locked file on Windows: the temp folder is cleaned by the OS later */
      }
    }
  }
  return { ok: checks.every((c) => c.ok), checks, ms: Date.now() - t0 };
}

export function formatCheck(c: Check): string {
  return `${c.ok ? '✓' : '✗'} ${c.name}${c.detail ? `  (${c.detail})` : ''}  ${(c.ms / 1000).toFixed(1)} s`;
}
