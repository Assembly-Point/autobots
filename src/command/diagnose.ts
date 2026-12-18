// Health checks for the command center's own surroundings: the runtime, git, the folder, the queue and the runner.
import type { OrchestratorState } from './liveness.ts';

export interface Check {
  name: string;
  ok: boolean;
  detail: string;
}

export interface Facts {
  nodeVersion: string;
  gitFound: boolean;
  folderWritable: boolean;
  queueError: string | null;
  queueFile: string;
  lockHeld: boolean;
  orchestrator: OrchestratorState;
}

/** Node 22.18 or newer, as package.json requires. */
export function nodeAtLeast(version: string, major = 22, minor = 18): boolean {
  const [maj, min] = version.replace(/^v/, '').split('.').map(Number);
  return maj! > major || (maj === major && min! >= minor);
}

export function diagnose(f: Facts): Check[] {
  const node = nodeAtLeast(f.nodeVersion);
  return [
    { name: 'node', ok: node, detail: node ? `${f.nodeVersion}` : `${f.nodeVersion}; needs 22.18 or newer` },
    { name: 'git', ok: f.gitFound, detail: f.gitFound ? 'found on the PATH' : 'not found on the PATH' },
    { name: 'folder', ok: f.folderWritable, detail: f.folderWritable ? 'writable' : 'cannot write to the command folder' },
    { name: 'queue', ok: f.queueError === null, detail: f.queueError ?? `readable (${f.queueFile})` },
    { name: 'lock', ok: !f.lockHeld, detail: f.lockHeld ? 'a lock file is present: another writer, or a crash left it' : 'free' },
    {
      name: 'orchestrator',
      ok: f.orchestrator === 'alive',
      detail: f.orchestrator === 'alive' ? 'alive' : `${f.orchestrator}; start the runner or run "npm run command -- beat"`,
    },
  ];
}

export function formatChecks(checks: Check[]): string[] {
  const lines = checks.map((c) => `${c.ok ? 'ok  ' : 'FAIL'}  ${c.name.padEnd(12)} ${c.detail}`);
  lines.push(checks.every((c) => c.ok) ? 'Verdict: all checks pass' : `Verdict: ${checks.filter((c) => !c.ok).length} check(s) failing`);
  return lines;
}
