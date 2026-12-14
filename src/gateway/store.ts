import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

/**
 * The history of gateway requests (data/gateway.db): who called what, tokens, cost, duration. Never the texts, never a key.
 * Days are the computer's local days, so "today" means what it says.
 */
export interface Row {
  t: number;
  day: string;
  app: string;
  provider: string;
  model: string;
  method: string;
  path: string;
  state: string;
  status: number | null;
  tokensIn: number | null;
  tokensOut: number | null;
  cost: number;
  priced: boolean;
  durationMs: number;
  waitMs: number;
  errorKind: string;
  images: number;
}

export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface Totals {
  requests: number;
  errors: number;
  cost: number;
  tokensIn: number;
  tokensOut: number;
  unpriced: number;
}
export interface Group extends Totals {
  day?: string;
  app?: string;
  provider?: string;
  model?: string;
}
export interface SavingRow {
  day?: string;
  app?: string;
  requests: number;
  estimated: number;
  humanMinutes: number;
  aiCost: number;
  estimatorCost: number;
}

type By = 'day' | 'app' | 'provider' | 'model';
export interface Filter {
  /** First local day included. */
  since?: string;
  app?: string;
  provider?: string;
  /** Epoch ms: only requests after it. */
  after?: number;
}

const SUMS = `COUNT(*) AS requests, COALESCE(SUM(state != 'done'), 0) AS errors, COALESCE(SUM(cost), 0) AS cost,
  COALESCE(SUM(tokens_in), 0) AS tokensIn, COALESCE(SUM(tokens_out), 0) AS tokensOut, COALESCE(SUM(priced = 0), 0) AS unpriced`;

export class History {
  private db: DatabaseSync | null = null;
  private file: string;
  constructor(file: string) {
    this.file = file;
  }

  /** Opened on first use, so an autobots that never serves the gateway creates no file. */
  private open(): DatabaseSync {
    if (this.db) return this.db;
    if (this.file !== ':memory:') mkdirSync(dirname(this.file), { recursive: true });
    const db = new DatabaseSync(this.file);
    db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 2000;
      CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY, t INTEGER NOT NULL, day TEXT NOT NULL, app TEXT NOT NULL, provider TEXT NOT NULL, model TEXT NOT NULL,
        method TEXT NOT NULL, path TEXT NOT NULL, state TEXT NOT NULL, status INTEGER, tokens_in INTEGER, tokens_out INTEGER,
        cost REAL NOT NULL, priced INTEGER NOT NULL, duration_ms INTEGER NOT NULL, wait_ms INTEGER NOT NULL, error_kind TEXT NOT NULL,
        images INTEGER NOT NULL, human_minutes REAL, estimator_cost REAL NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS requests_day ON requests (day, app);
      CREATE INDEX IF NOT EXISTS requests_provider ON requests (provider, t);`);
    this.db = db;
    return db;
  }

  close() {
    this.db?.close();
    this.db = null;
  }

  ok(): boolean {
    try {
      this.open().prepare('SELECT 1').get();
      return true;
    } catch {
      return false;
    }
  }

  record(r: Row): number {
    const res = this.open()
      .prepare(`INSERT INTO requests (t, day, app, provider, model, method, path, state, status, tokens_in, tokens_out, cost, priced, duration_ms, wait_ms, error_kind, images)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(r.t, r.day, r.app, r.provider, r.model, r.method, r.path, r.state, r.status, r.tokensIn, r.tokensOut, r.cost, r.priced ? 1 : 0, r.durationMs, r.waitMs, r.errorKind, r.images);
    return Number(res.lastInsertRowid);
  }

  setEstimate(id: number, minutes: number | null, cost: number) {
    this.open().prepare('UPDATE requests SET human_minutes = ?, estimator_cost = estimator_cost + ? WHERE id = ?').run(minutes, cost, id);
  }

  private where(f: Filter): { sql: string; args: SQLInputValue[] } {
    const parts: string[] = [];
    const args: SQLInputValue[] = [];
    const add = (sql: string, v: SQLInputValue | undefined) => {
      if (v === undefined) return;
      parts.push(sql);
      args.push(v);
    };
    add('day >= ?', f.since);
    add('app = ?', f.app);
    add('provider = ?', f.provider);
    add('t > ?', f.after);
    return { sql: parts.length ? `WHERE ${parts.join(' AND ')}` : '', args };
  }

  totals(f: Filter = {}): Totals {
    const w = this.where(f);
    return this.open().prepare(`SELECT ${SUMS} FROM requests ${w.sql}`).get(...w.args) as unknown as Totals;
  }

  /** Sums grouped by any of day, app, provider, model, oldest day first, then costliest. */
  groups(by: By[], f: Filter = {}): Group[] {
    const w = this.where(f);
    const cols = by.join(', ');
    return this.open().prepare(`SELECT ${cols}, ${SUMS} FROM requests ${w.sql} GROUP BY ${cols} ORDER BY ${by.includes('day') ? 'day, ' : ''}cost DESC, requests DESC`).all(...w.args) as unknown as Group[];
  }

  /** Every tool ever seen, with its request count and last call. */
  apps(): { app: string; requests: number; last: number }[] {
    return this.open().prepare('SELECT app, COUNT(*) AS requests, MAX(t) AS last FROM requests GROUP BY app ORDER BY last DESC').all() as unknown as { app: string; requests: number; last: number }[];
  }

  /** The costliest requests of a tool (metadata only). */
  top(f: Filter, limit = 20): Record<string, unknown>[] {
    const w = this.where(f);
    return this.open()
      .prepare(`SELECT t, app, provider, model, state, status, tokens_in AS tokensIn, tokens_out AS tokensOut, cost, duration_ms AS durationMs
        FROM requests ${w.sql} ORDER BY cost DESC, duration_ms DESC LIMIT ?`)
      .all(...w.args, limit) as Record<string, unknown>[];
  }

  lastError(f: Filter = {}): { t: number; app: string; provider: string; model: string; status: number | null; kind: string } | null {
    const w = this.where(f);
    const sql = `${w.sql ? `${w.sql} AND` : 'WHERE'} state = 'error'`;
    return (this.open().prepare(`SELECT t, app, provider, model, status, error_kind AS kind FROM requests ${sql} ORDER BY t DESC LIMIT 1`).get(...w.args) as never) ?? null;
  }

  savings(by: 'day' | 'app', f: Filter = {}): SavingRow[] {
    const w = this.where(f);
    return this.open()
      .prepare(`SELECT ${by}, COUNT(*) AS requests, COUNT(human_minutes) AS estimated, COALESCE(SUM(human_minutes), 0) AS humanMinutes,
        COALESCE(SUM(cost), 0) AS aiCost, COALESCE(SUM(estimator_cost), 0) AS estimatorCost FROM requests ${w.sql} GROUP BY ${by} ORDER BY ${by === 'day' ? 'day' : 'humanMinutes DESC'}`)
      .all(...w.args) as unknown as SavingRow[];
  }

  /** What the local model did: used to compare with a paid model and to estimate electricity. */
  localUsage(f: Filter = {}): { requests: number; tokensIn: number; tokensOut: number; busyMs: number } {
    const w = this.where({ ...f, provider: 'local' });
    return this.open()
      .prepare(`SELECT COUNT(*) AS requests, COALESCE(SUM(tokens_in), 0) AS tokensIn, COALESCE(SUM(tokens_out), 0) AS tokensOut, COALESCE(SUM(duration_ms), 0) AS busyMs
        FROM requests ${w.sql} AND state = 'done' AND method = 'POST'`)
      .get(...w.args) as unknown as { requests: number; tokensIn: number; tokensOut: number; busyMs: number };
  }
}
