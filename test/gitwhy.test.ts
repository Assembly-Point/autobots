import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plainGit } from '../src/gitwhy.ts';

test('plainGit turns common git refusals into a sentence with the next step', () => {
  const cases: Array<[string, RegExp]> = [
    ["fatal: unable to access 'https://github.com/a/b/': Could not resolve host: github.com", /Cannot reach the remote/],
    ['git@github.com: Permission denied (publickey).\nfatal: Could not read from remote repository.', /refused the sign-in/],
    ['remote: Repository not found.\nfatal: repository \'https://github.com/a/b/\' not found', /not found/],
    [' ! [rejected]        main -> main (fetch first)\nerror: failed to push some refs', /Pull or Sync first/],
    ['hint: Diverging branches can\'t be fast-forwarded\nfatal: Not possible to fast-forward, aborting.', /Use Sync/],
    ['error: Your local changes to the following files would be overwritten by merge:\n\tREADME.md', /Commit them first/],
    ['Author identity unknown\n*** Please tell me who you are.', /user\.name/],
    ['remote: error: GH006: Protected branch update failed for refs/heads/main.', /protects this branch/],
    ["fatal: Unable to create '/x/.git/index.lock': File exists.", /Another git command/],
  ];
  for (const [raw, want] of cases) assert.match(plainGit(raw) ?? '', want, raw);
});

test('plainGit leaves unknown text alone', () => {
  assert.equal(plainGit('fetched'), null);
  assert.equal(plainGit('error: something new and strange'), null);
});
