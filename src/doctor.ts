import { existsSync, readFileSync, statfsSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { oneLine } from './util.ts';

/** The checks behind `autobots doctor` that need more than a lookup, and how its report is printed. */

export interface Check {
  /** ok: ✓, fail: ✗ with its fix, off: an optional extra that is not set up, which is not a problem. */
  status: 'ok' | 'fail' | 'off';
  text: string;
  /** What to do about it, in one line. */
  fix?: string;
  /** Autobots cannot work properly while this fails, so doctor exits with 1. */
  required?: boolean;
}
export interface Section {
  title: string;
  checks: Check[];
}

const GB = 1024 ** 3;
/** Every running task has its own worktree; with less than this, git and installs start failing. */
export const MIN_FREE_BYTES = GB;

/** Does an autobots dashboard answer here? No token is sent, since another program may own the port. */
async function isAutobots(host: string, port: number): Promise<boolean> {
  try {
    const r = await fetch(`http://${host}:${port}/api/summary`, { signal: AbortSignal.timeout(3000) });
    const b = (await r.json()) as { running?: unknown; error?: { code?: string } } | null;
    return r.ok ? Array.isArray(b?.running) : b?.error?.code === 'auth_required';
  } catch {
    return false;
  }
}

/** Can the dashboard listen on its port, or is autobots already there? */
export async function checkPort(host: string, port: number, platform: string = process.platform): Promise<Check> {
  const code = await new Promise<string | null>((done) => {
    const s = createServer();
    s.once('error', (e: NodeJS.ErrnoException) => done(e.code ?? e.message));
    try {
      s.listen(port, host, () => s.close(() => done(null)));
    } catch (e) {
      done((e as NodeJS.ErrnoException).code ?? (e as Error).message); // a port above 65535 throws
    }
  });
  if (!code) return { status: 'ok', required: true, text: `Port ${port} is free` };
  const change = 'set "port" in config.json, or start with: npm start -- --port 4800';
  if (code === 'EADDRINUSE') {
    if (await isAutobots(host === '0.0.0.0' ? '127.0.0.1' : host, port)) return { status: 'ok', required: true, text: `Port ${port}: autobots is running` };
    const find = platform === 'win32' ? `netstat -ano | findstr :${port}` : `lsof -i :${port}`;
    return { status: 'fail', required: true, text: `Port ${port} is in use by another program`, fix: `find it with: ${find}   or ${change}` };
  }
  if (code === 'EADDRNOTAVAIL' || code === 'ENOTFOUND') return { status: 'fail', required: true, text: `Host ${host} is not an address of this computer`, fix: 'set "host" in config.json to 127.0.0.1' };
  return { status: 'fail', required: true, text: `Port ${port} cannot be opened (${code})`, fix: change };
}

/** Is config.json there and readable? A broken one is ignored at startup, so every setting silently goes back to its default. */
export function checkConfig(home: string): Check {
  const file = join(home, 'config.json');
  if (!existsSync(file)) return { status: 'ok', required: true, text: `No config.json yet, using the defaults (${file})` };
  try {
    const v: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new Error('it must hold one { } object');
    return { status: 'ok', required: true, text: `Config: ${file}` };
  } catch (e) {
    return { status: 'fail', required: true, text: `Config is ignored: ${file}: ${(e as Error).message}`, fix: 'correct the file (often a trailing comma or a single \\ in a path), or delete it to use the defaults' };
  }
}

/** Room on the disk that holds the data folder, where worktrees live. `free` is injectable for tests. */
export function checkDisk(home: string, free: (dir: string) => number = (d) => { const s = statfsSync(d); return s.bavail * s.bsize; }): Check {
  let bytes: number;
  try {
    bytes = free(home);
  } catch {
    return { status: 'off', text: 'Free disk space could not be read' };
  }
  const text = `${(bytes / GB).toFixed(1)} GB free on the disk holding ${home}`;
  return bytes >= MIN_FREE_BYTES
    ? { status: 'ok', required: true, text }
    : { status: 'fail', required: true, text, fix: `free up space (at least ${MIN_FREE_BYTES / GB} GB), or move the data folder by setting AUTOBOTS_HOME` };
}

const ICON = { ok: '✓', fail: '✗', off: '-' } as const;

/** The whole report, one line per check under its section header, then a verdict. `ok` is false when a required check failed. */
export function formatReport(sections: Section[]): { text: string; ok: boolean } {
  const lines: string[] = [];
  for (const s of sections.filter((x) => x.checks.length)) {
    lines.push(s.title);
    for (const c of s.checks) {
      const optional = c.status === 'fail' && !c.required && !c.text.includes('(optional') ? ' (optional)' : '';
      lines.push(`  ${ICON[c.status]} ${oneLine(c.text, 400)}${optional}${c.status !== 'ok' && c.fix ? ` → ${c.fix}` : ''}`);
    }
    lines.push('');
  }
  const failed = sections.flatMap((s) => s.checks).filter((c) => c.status === 'fail');
  const required = failed.filter((c) => c.required).length;
  const optional = failed.length - required;
  const extra = optional ? ` ${optional} optional ${optional === 1 ? 'check' : 'checks'} failed.` : '';
  lines.push(required ? `✗ ${required} required ${required === 1 ? 'check' : 'checks'} failed.${extra}` : `✓ Ready: every required check passed.${extra}`);
  return { text: lines.join('\n'), ok: !required };
}
