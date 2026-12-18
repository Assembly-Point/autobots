import { spawn } from 'node:child_process';
import { formatInsights, formatQueue, formatStatus, findingsOf, fromDisk, fromLive, type LiveState, type Snapshot } from './commandcenter.ts';
import type { Config } from './config.ts';
import { insights } from './insights.ts';
import { notifyCommand } from './notify.ts';
import { escalate, opsTools, type OpsEnv } from './opstools.ts';
import { serveMcp } from './mcp.ts';
import { formatCheck, selftest } from './selftest.ts';
import { findingKey, type Finding } from './watchdog.ts';

/**
 * The command center commands of the CLI: status, watch, queue, insights, escalate, pause, resume, ops-mcp.
 * Kept out of cli.ts so that file stays small; everything here talks to the running server, or reads state from
 * disk when it is down, and never boots a runner of its own.
 */

export const CC_HELP = `Command center:
  status [--json]        Is autobots alive, what runs, and every problem now (stalled agents, stuck scheduler, failing CI,
                         failed deploys, blocked or long-waiting tasks); exits 2 on a critical problem, works when it is down
  watch [--every <s>]    status, refreshed every 15 s (or <s>); a desktop notification for each new critical problem
  queue                  The execution queue in the order it will run, and why each task waits
  insights [--days <n>]  Recurring inefficiencies: engine delivery rates, checks failing across tasks, churn, slow stages,
                         and which engine to escalate each blocked task to (--json for scripts)
  escalate <id> [engine] Retry a blocked task with another engine (the best untried one when none is named)
  pause | resume         Stop starting new tasks, or start again
  selftest [--keep]      Start a throwaway autobots (own data folder, own port, paused), drive its API, stop it and
                         check what it saved; never touches your data (--keep leaves the temp folder to look at)
  ops-mcp                Serve the command center as MCP tools (stdio) for Claude Code or another agent
`;

export function liveEnv(cfg: Pick<Config, 'port' | 'token' | 'home' | 'pollMs'>): OpsEnv {
  const base = `http://127.0.0.1:${cfg.port}`;
  const headers = { 'content-type': 'application/json', 'x-autobots': '1', ...(cfg.token ? { authorization: `Bearer ${cfg.token}` } : {}) };
  const call = async (path: string, body?: unknown) => {
    const r = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15_000) });
    const j = (await r.json().catch(() => ({}))) as { error?: { message?: string } };
    if (!r.ok) throw new Error(j.error?.message ?? `HTTP ${r.status}`);
    return j;
  };
  return {
    async snapshot(): Promise<Snapshot> {
      try {
        const [s, h] = await Promise.all([call('/api/state') as Promise<unknown>, call('/api/health').catch(() => undefined)]);
        return fromLive(s as LiveState, cfg.pollMs, h as { version?: string; commit?: string } | undefined);
      } catch (e) {
        // Only "nothing answers" falls back to disk; a server that answers with an error is a real error.
        if ((e as Error).cause || (e as Error).name === 'TimeoutError') return fromDisk(cfg.home, Date.now(), cfg.pollMs);
        throw e;
      }
    },
    post: (path, body) => call(path, body ?? {}),
  };
}

const flagOf = (rest: string[], n: string) => {
  const i = rest.indexOf(`--${n}`);
  return i >= 0 ? rest[i + 1] : undefined;
};

function notify(f: Finding) {
  if (process.env.NOTIFY === 'off') return;
  const c = notifyCommand('autobots needs attention', f.text);
  if (!c) return;
  try {
    spawn(c.cmd, c.args, { env: { ...process.env, ...c.env }, stdio: 'ignore', windowsHide: true }).on('error', () => {}).unref();
  } catch {
    /* notifications are best effort */
  }
}

/** Runs a command center command. Returns false when `cmd` is not one of them. */
export async function commandCenter(cmd: string, rest: string[], cfg: Config): Promise<boolean> {
  const env = liveEnv(cfg);
  switch (cmd) {
    case 'status': {
      const s = await env.snapshot();
      const fs = findingsOf(s);
      if (rest.includes('--json')) console.log(JSON.stringify({ source: s.source, now: s.now, paused: s.paused, tickAt: s.tickAt, startedAt: s.startedAt, version: s.version, findings: fs }, null, 2));
      else console.log(formatStatus(s, fs).join('\n'));
      if (fs.some((f) => f.level === 'crit')) process.exitCode = 2;
      return true;
    }
    case 'watch': {
      const every = Math.max(2, Number(flagOf(rest, 'every')) || 15) * 1000;
      const seen = new Set<string>();
      let first = true;
      const pass = async () => {
        let lines: string[];
        try {
          const s = await env.snapshot();
          const fs = findingsOf(s);
          // The first look only learns what is already wrong; later looks announce what is new.
          for (const f of fs.filter((x) => x.level === 'crit')) {
            const k = findingKey(f);
            if (!seen.has(k) && !first) notify(f);
            seen.add(k);
          }
          first = false;
          lines = formatStatus(s, fs);
        } catch (e) {
          lines = [`could not read autobots: ${(e as Error).message}`];
        }
        if (process.stdout.isTTY) process.stdout.write('\x1b[2J\x1b[H');
        console.log(`${new Date().toLocaleTimeString()} · every ${every / 1000} s · Ctrl+C to stop\n`);
        console.log(lines.join('\n'));
      };
      await pass();
      const timer = setInterval(() => void pass(), every);
      await new Promise<void>((done) => process.on('SIGINT', () => (clearInterval(timer), done())));
      return true;
    }
    case 'queue': {
      console.log(formatQueue(await env.snapshot()).join('\n'));
      return true;
    }
    case 'insights': {
      const s = await env.snapshot();
      const days = Number(flagOf(rest, 'days')) > 0 ? Number(flagOf(rest, 'days')) : 14;
      const ready = s.engines.length ? s.engines.filter((e) => e.ready && e.inOrder).map((e) => e.name) : undefined;
      const x = insights(s.tasks, s.now, { days, ...(ready ? { ready } : {}) });
      console.log(rest.includes('--json') ? JSON.stringify(x, null, 2) : formatInsights(x).join('\n'));
      return true;
    }
    case 'escalate': {
      const [id, engine] = rest.filter((w) => !w.startsWith('--'));
      if (!id) {
        console.error('autobots: escalate needs a task id.\nUsage: autobots escalate <id> [engine]');
        process.exitCode = 1;
        return true;
      }
      console.log(await escalate(env, id, engine));
      return true;
    }
    case 'pause':
    case 'resume': {
      const r = (await env.post('/api/runner', { paused: cmd === 'pause' })) as { paused: boolean };
      console.log(r.paused ? 'Paused: running tasks finish, nothing new starts. Resume with: autobots resume' : 'Resumed: queued tasks start again.');
      return true;
    }
    case 'selftest': {
      console.log('Starting a throwaway autobots to test it end to end…');
      const r = await selftest({ keep: rest.includes('--keep'), log: (c) => console.log(formatCheck(c)) });
      console.log(r.ok ? `Self-test passed in ${(r.ms / 1000).toFixed(1)} s.` : `Self-test FAILED: ${r.checks.filter((c) => !c.ok).length} of ${r.checks.length} checks.`);
      if (!r.ok) process.exitCode = 1;
      return true;
    }
    case 'ops-mcp': {
      // stdout belongs to the protocol: nothing else may print there.
      await serveMcp(opsTools(env), process.stdin, process.stdout, { name: 'autobots-ops', version: '0.1.0' });
      return true;
    }
    default:
      return false;
  }
}
