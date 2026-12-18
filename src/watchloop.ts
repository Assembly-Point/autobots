import { appendFindingEvent, FindingTracker, readFindingEvents } from './findinglog.ts';
import { notify } from './notify.ts';
import { stageAverages } from './progress.ts';
import type { Runner } from './runner.ts';
import { diagnose, type Finding, type WatchInput } from './watchdog.ts';
import { postNews } from './webhook.ts';

/**
 * The watchdog inside the server: once a minute it runs the same rules as `autobots status`, so a stalled agent,
 * a stuck scheduler, failing CI or a failed deploy is noticed while nobody is looking. Each new problem is logged
 * once (the dashboard's activity feed and events.jsonl); a critical one also raises a desktop notification and,
 * when `notifyWebhook` is set, a POST. Every appearance and disappearance goes to data/findings.jsonl.
 */

/** What the runner knows, as the watchdog's input. */
export function watchInput(r: Pick<Runner, 'store' | 'cfg' | 'lastTickAt' | 'engineStatus'>, now: number): WatchInput {
  const tasks = r.store.state.tasks;
  return {
    now,
    tasks,
    paused: r.store.state.paused,
    serverUp: true,
    tickAt: r.lastTickAt,
    pollMs: r.cfg.pollMs,
    engines: r.engineStatus(),
    timing: stageAverages(tasks.flatMap((t) => t.attempts)),
  };
}

export interface WatchLoopDeps {
  input(now: number): WatchInput;
  tracker: FindingTracker;
  log(level: 'warn' | 'err', msg: string, task?: string): void;
  alert(f: Finding): void;
}

/** One look. Returns what was new, for tests. */
export function watchOnce(d: WatchLoopDeps, now: number): Finding[] {
  // A paused runner is your choice, not news; the inbox is on the dashboard already.
  const fs = diagnose(d.input(now)).filter((f) => f.kind !== 'paused');
  const { opened } = d.tracker.update(fs, now);
  for (const f of opened) {
    if (f.level === 'info') continue;
    d.log(f.level === 'crit' ? 'err' : 'warn', `watchdog: ${f.text}`, f.task);
    if (f.level === 'crit') d.alert(f);
  }
  return opened;
}

export function startWatchLoop(r: Runner, o: { hook?: string | null; everyMs?: number } = {}): () => void {
  const home = r.cfg.home;
  const tracker = new FindingTracker((e) => appendFindingEvent(home, e), readFindingEvents(home));
  const deps: WatchLoopDeps = {
    input: (now) => watchInput(r, now),
    tracker,
    log: (level, msg, task) => r.log.add(level, msg, task),
    alert: (f) => {
      notify('autobots needs attention', f.text);
      if (o.hook) void postNews(o.hook, { event: 'watchdog', level: f.level, kind: f.kind, text: f.text, ...(f.task ? { task: f.task } : {}), ...(f.repo ? { repo: f.repo } : {}) }, (m) => r.log.add('warn', m));
    },
  };
  // The first look waits a full interval: a fresh start has not ticked or scanned yet, and that is not a problem.
  const timer = setInterval(() => {
    try {
      watchOnce(deps, Date.now());
    } catch (e) {
      r.log.add('warn', `watchdog failed (continuing): ${(e as Error).message}`);
    }
  }, o.everyMs ?? 60_000);
  timer.unref?.();
  return () => clearInterval(timer);
}
