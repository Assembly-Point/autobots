#!/usr/bin/env node
// The agent command center: `npm run command -- help`. Logic lives in src/command/.
import { defaultContext, runCommand } from './command/cli.ts';

process.exitCode = await runCommand(process.argv.slice(2), defaultContext());
