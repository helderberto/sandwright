import { fileURLToPath } from 'node:url';
import type { HookConfig } from './types.ts';

// Mounted read-only into the sandbox: the hook's files import nothing outside it.
export const STOP_HOOK_DIR = fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '');

// A full test run can be slow; past this, Claude Code only notes the timeout.
const TIMEOUT_SECONDS = 30 * 60;

// Base64 keeps any quote in a check command away from the shell.
const encode = (config: HookConfig) => Buffer.from(JSON.stringify(config)).toString('base64');

// Claude Code settings, passed with --settings, so no project commits a hook.
export const hookSettings = (config: HookConfig) => {
  const matchers = [
    {
      hooks: [
        {
          type: 'command' as const,
          command: `node '${STOP_HOOK_DIR}/main.ts' ${encode(config)}`,
          timeout: TIMEOUT_SECONDS,
        },
      ],
    },
  ];
  return { hooks: { Stop: matchers, SubagentStop: matchers } };
};
