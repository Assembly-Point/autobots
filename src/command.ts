#!/usr/bin/env node
// The agent command center: `npm run command -- help`, or `npm run command -- mcp` to serve it as MCP tools.
// Logic lives in src/command/.
import { serveMcp } from './mcp.ts';
import { defaultContext, runCommand } from './command/cli.ts';
import { commandTools } from './command/tools.ts';

const argv = process.argv.slice(2);
if (argv[0] === 'mcp') {
  const ctx = defaultContext();
  await serveMcp(commandTools(ctx), process.stdin, process.stdout, { name: 'autobots-command', version: '0.1.0' });
} else {
  process.exitCode = await runCommand(argv, defaultContext());
}
