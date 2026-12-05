import { resolve } from 'node:path';
import type { CleanArgs } from './types.ts';

const USAGE = 'Usage: sandwright clean [--repo <path>] [--branches] [--force] [--yes]';

const SWITCHES = { '--branches': 'branches', '--force': 'force', '--yes': 'yes' } as const;

const isSwitch = (flag: string): flag is keyof typeof SWITCHES => Object.hasOwn(SWITCHES, flag);

const parse = ({
  argv,
  cwd,
  parsed,
}: {
  argv: readonly string[];
  cwd: string;
  parsed: CleanArgs;
}): CleanArgs => {
  const [flag, ...rest] = argv;
  if (flag === undefined) {
    return parsed;
  }
  if (isSwitch(flag)) {
    return parse({ argv: rest, cwd, parsed: { ...parsed, [SWITCHES[flag]]: true } });
  }
  if (flag === '--repo') {
    const [value, ...after] = rest;
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`--repo needs a path. ${USAGE}`);
    }
    return parse({ argv: after, cwd, parsed: { ...parsed, repo: resolve(cwd, value) } });
  }
  throw new Error(`Unknown clean option: ${flag}. ${USAGE}`);
};

export const parseCleanArgs = ({ argv, cwd }: { argv: readonly string[]; cwd: string }) =>
  parse({ argv, cwd, parsed: { repo: cwd, branches: false, force: false, yes: false } });
