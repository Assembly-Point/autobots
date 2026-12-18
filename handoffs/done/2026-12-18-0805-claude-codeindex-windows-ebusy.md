---
status: done
---
# Fix the MCP search test's EBUSY cleanup on Windows

- **Agent:** claude (Opus 5.5)
- **Asked at:** 2026-12-18 08:04
- **Finished at:** 2026-12-18 08:10

## Asked
Main's Windows CI failed in test/codeindex.test.ts ("the MCP server speaks the protocol over stdio") with EBUSY deleting ab-root-*/ab-idx-*, even after 2169bb8. Find the real cause and fix it without disabling the test.

## Plan
- [x] read c81a93e and 2169bb8 and the failing log
- [x] close the server's stdin instead of killing it, and wait for exit (kill only after 15 s)
- [x] delete with test/teardown.ts removeTemp instead of rmSync maxRetries
- [x] changelog line: none, not user-visible
- [x] codeindex tests and typecheck pass; PR CI green on all platforms

## Decisions
- Root cause: child.kill() ended the server but not the git processes its background indexer and repo discovery start with cwd inside the repo. Windows does not kill grandchildren, and a folder that is a live process's working directory cannot be removed (EBUSY). Closing stdin is how engines stop the server; it returns from serveMcp and node exits only once those git children finish.
- rmSync's maxRetries never helped here: Node's rimraf retries only the top folder's rmdir, and an EBUSY on a nested folder (ab-idx-*) is thrown at once. removeTemp retries the whole delete.

## Files touched
- `test/codeindex.test.ts`

## Changelog line
none: not user-visible

## Retro
- **Duration:** about 10 minutes.
- **Verified how:** tests (codeindex.test.ts on Linux, server exits in ~0.5 s after stdin closes) and the PR's Windows CI run.
- **Wasted time on:** nothing.
- **Faster next time:** for EBUSY on Windows, look for orphaned grandchildren whose cwd is the folder before adding retries.
- **Perfect?** yes.
- **Follow-up:** none.
