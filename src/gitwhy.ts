// git explains a refusal in its own words ("! [rejected] main -> main (fetch first)", "fatal: unable to access ...").
// The Projects table shows a short sentence that says what happened and what to do; the raw text stays available beside it.

const RULES: Array<[RegExp, string]> = [
  [/could not resolve host|unable to access .*(timed out|connection|resolve)|network is unreachable|connection (timed out|refused)|operation timed out/i, 'Cannot reach the remote. Check the network, then try again.'],
  [/authentication failed|permission denied \(publickey|could not read (username|password)|invalid username or password|terminal prompts disabled|403/i, 'The remote refused the sign-in. Sign in to git on this computer, then try again.'],
  [/repository not found|does not appear to be a git repository|404/i, 'The remote repository was not found: it may have moved, been deleted, or you lost access.'],
  [/\[rejected\].*\(fetch first\)|\[rejected\].*non-fast-forward|updates were rejected because the (remote|tip)/i, 'The remote has commits this clone does not have. Pull or Sync first, then push.'],
  [/not possible to fast-forward|diverging branches|cannot fast-forward/i, 'This clone and the remote both have new commits. Use Sync to put this clone\'s commits on top.'],
  [/would be overwritten by (merge|checkout)|please commit your changes or stash them|your local changes to the following files/i, 'Uncommitted changes are in the way. Commit them first, then try again.'],
  [/please tell me who you are|unable to auto-detect email address/i, 'git does not know your name and email yet. Set user.name and user.email, then try again.'],
  [/protected branch|GH006/i, 'The remote protects this branch: push to another branch and open a pull request.'],
  [/index\.lock.*file exists|another git process seems to be running/i, 'Another git command is using this clone. Wait for it to finish, then try again.'],
  [/unmerged files|you have unmerged paths|merge conflict/i, 'This clone is in the middle of a merge with conflicts. Finish or abort it first.'],
  [/hook declined|pre-receive hook declined|pre-commit hook/i, 'A git hook refused the change: see what git said below.'],
];

/** A plain sentence for git's raw error text, or null when it is not one we recognise (the raw text is shown then). */
export function plainGit(raw: string): string | null {
  for (const [re, text] of RULES) if (re.test(raw)) return text;
  return null;
}
