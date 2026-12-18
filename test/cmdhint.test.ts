import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
const { splitHint } = await import('../ui/lib/' + 'cmdhint.js');
const { installHint, ENGINE_GUIDES } = await import('../src/firstrun.ts');

describe('splitHint', () => {
  it('keeps the aside out of the command', () => {
    assert.deepEqual(splitHint('npm install -g @openai/codex   (or run setup.bat)'), [{ cmd: 'npm install -g @openai/codex' }, { note: '(or run setup.bat)' }]);
  });

  it('turns "x, then y" into two commands', () => {
    assert.deepEqual(splitHint('brew install gh, then gh auth login'), [{ cmd: 'brew install gh' }, { cmd: 'gh auth login' }]);
  });

  it('treats advice as a note and pulls out a trailing command', () => {
    assert.deepEqual(splitHint('see https://github.com/cli/cli#installation, then gh auth login'), [{ note: 'see https://github.com/cli/cli#installation' }, { cmd: 'gh auth login' }]);
    assert.deepEqual(splitHint('install Node 22 from https://nodejs.org (too old), or use nvm: nvm install --lts'), [{ note: 'install Node 22 from https://nodejs.org (too old), or use nvm:' }, { cmd: 'nvm install --lts' }]);
    assert.deepEqual(splitHint('run setup.bat (it installs agy for you)'), [{ note: 'run setup.bat (it installs agy for you)' }]);
  });

  it('never offers prose as a command for any real hint', () => {
    const hints = [
      ...(['node', 'git', 'gh'] as const).flatMap((t) => (['win32', 'darwin', 'linux'] as const).map((p) => installHint(t, p))),
      ...ENGINE_GUIDES.flatMap((g: { install: Record<string, string | null> }) => Object.values(g.install).filter(Boolean)),
    ];
    for (const h of hints) for (const p of splitHint(h)) {
      if (p.cmd) assert.doesNotMatch(p.cmd, /^(install|see|run|or)\b|\s{2,}|, then /i, `${h} -> ${p.cmd}`);
    }
  });
});
