import { fileURLToPath } from 'node:url';
import type { SessionConfig } from './types.ts';

// Mounted read-only into the sandbox: the hook's files import nothing outside it.
export const SESSION_HOOK_DIR = fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '');

// Base64 keeps any quote in the issue away from the shell.
const encode = (config: SessionConfig) => Buffer.from(JSON.stringify(config)).toString('base64');

// Claude Code hooks, passed with --settings. Neither blocks.
export const sessionHooks = (config: SessionConfig) => {
  const matchers = [
    {
      hooks: [
        {
          type: 'command' as const,
          command: `node '${SESSION_HOOK_DIR}/main.ts' ${encode(config)}`,
        },
      ],
    },
  ];
  return { SessionStart: matchers, PreCompact: matchers };
};
