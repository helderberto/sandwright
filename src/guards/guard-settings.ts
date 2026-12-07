import { join } from 'node:path';
import { GUARD_DIR } from './constants.ts';

export const guardHookPath = (claudeHome: string) =>
  join(claudeHome, GUARD_DIR, 'src', 'guards', 'hook.ts');

const hookFor = ({ matcher, hook }: { matcher: string; hook: string }) => ({
  matcher,
  hooks: [{ type: 'command' as const, command: `node '${hook}'` }],
});

export const guardHooks = (claudeHome: string) => {
  const hook = guardHookPath(claudeHome);
  return {
    PreToolUse: [
      hookFor({ matcher: 'Bash', hook }),
      hookFor({ matcher: 'Edit|Write|MultiEdit', hook }),
    ],
  };
};
