import { RUN_IDS_FLAG, SHELLS } from './constants.ts';
import type { Shell } from './types.ts';

const USAGE = `Usage: sandwright completion <${SHELLS.join('|')}>`;

const isShell = (arg: string | undefined): arg is Shell => SHELLS.some((shell) => shell === arg);

export const parseCompletionArgs = (
  argv: readonly string[],
): { readonly shell: Shell } | { readonly runIds: true } => {
  const [arg, ...rest] = argv;
  if (rest.length > 0) {
    throw new Error(USAGE);
  }
  if (arg === RUN_IDS_FLAG) {
    return { runIds: true };
  }
  if (!isShell(arg)) {
    throw new Error(USAGE);
  }
  return { shell: arg };
};
