import { ExecError } from './exec-error.ts';
import type { Exec } from './types.ts';

const COMMAND_KEY = /^hook\.(.+)\.command$/;

// git 2.54+ runs `hook.<name>.command` from config whatever `core.hooksPath` says.
// Each configured name gets switched off, so the repo can't have git run its program.
export const disableConfigHooks = async (git: Exec): Promise<readonly string[]> => {
  const keys = await git([
    'config',
    '--name-only',
    '-z',
    '--get-regexp',
    '^hook\\..*\\.command$',
  ]).catch((error: unknown) => {
    if (error instanceof ExecError && error.exitCode === 1) {
      return '';
    }
    throw error;
  });
  return keys
    .split('\0')
    .flatMap((key) => COMMAND_KEY.exec(key)?.[1] ?? [])
    .flatMap((name) => ['-c', `hook.${name}.enabled=false`]);
};
