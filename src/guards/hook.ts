import { text } from 'node:stream/consumers';
import { guardTool } from './guard-tool.ts';
import type { HookInput } from './types.ts';

// Claude Code takes exit 2 as a refusal, and hands stderr to the agent as the reason.
const REFUSED_EXIT_CODE = 2;

const reason = guardTool(JSON.parse(await text(process.stdin)) as HookInput);
if (reason !== null) {
  process.stderr.write(`${reason}\n`);
  process.exitCode = REFUSED_EXIT_CODE;
}
