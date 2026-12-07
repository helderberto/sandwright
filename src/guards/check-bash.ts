import { resolve, sep } from 'node:path';
import { checkShellWrite } from './check-shell-write.ts';
import { REFUSAL } from './constants.ts';
import type { GuardContext } from './types.ts';

const NO_VERIFY = /(?:^|\s)--no-verify\b/;
// git's own options, such as -C <dir>, may come before the subcommand.
const GIT_PUSH = /(?:^|[;&|(`]|\$\()\s*git(?:\s+-\S+(?:\s+[^-\s]\S*)?)*\s+push\b/m;
const GH = /(?:^|[;&|(`]|\$\()\s*gh(?:\s|$)/m;
const RM = /(?:^|[;&|(`]|\$\()\s*rm\s+([^;&|)`\n]+)/gm;

const unquote = (word: string) => word.replace(/^["']|["']$/g, '');

const isInside = ({ target, cwd }: { target: string; cwd: string }) =>
  !/^[~$]/.test(target) && resolve(cwd, target).startsWith(`${resolve(cwd)}${sep}`);

const isRiskyRm = ({ args, cwd }: { args: string; cwd: string }) => {
  const words = args.trim().split(/\s+/).map(unquote);
  const flags = words.filter((word) => word.startsWith('-')).join('');
  const targets = words.filter((word) => !word.startsWith('-'));
  return (
    /r/i.test(flags) && flags.includes('f') && targets.some((target) => !isInside({ target, cwd }))
  );
};

export const checkBash = ({ command, cwd, checkPaths }: { command: string } & GuardContext) => {
  if (NO_VERIFY.test(command)) {
    return REFUSAL.noVerify;
  }
  if (GIT_PUSH.test(command)) {
    return REFUSAL.gitPush;
  }
  if (GH.test(command)) {
    return REFUSAL.gh;
  }
  if ([...command.matchAll(RM)].some(([, args = '']) => isRiskyRm({ args, cwd }))) {
    return REFUSAL.rmRf;
  }
  return checkShellWrite({ command, cwd, checkPaths });
};
