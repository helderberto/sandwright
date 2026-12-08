import { resolve } from 'node:path';
import { WATCH_USAGE } from './constants.ts';
import type { WatchArgs } from './types.ts';

export const parseWatchArgs = ({
  argv,
  cwd,
}: {
  argv: readonly string[];
  cwd: string;
}): WatchArgs => {
  const [first, path, ...rest] = argv;
  if (first === undefined) {
    return { action: 'watch' };
  }
  if (first === '--list' && path === undefined) {
    return { action: 'list' };
  }
  if ((first === 'add' || first === 'rm') && path !== undefined && rest.length === 0) {
    return { action: first, repo: resolve(cwd, path) };
  }
  throw new Error(WATCH_USAGE);
};
