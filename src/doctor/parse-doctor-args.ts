import { resolve } from 'node:path';
import type { DoctorArgs } from './types.ts';

const USAGE = 'Usage: sandwright doctor [--repo <path>] [--json] [--fix]';

const parse = ({
  argv,
  cwd,
  parsed,
}: {
  argv: readonly string[];
  cwd: string;
  parsed: DoctorArgs;
}): DoctorArgs => {
  const [flag, value, ...rest] = argv;
  if (flag === undefined) {
    return parsed;
  }
  if (flag === '--json' || flag === '--fix') {
    return parse({
      argv: [value, ...rest].filter((arg) => arg !== undefined),
      cwd,
      parsed: { ...parsed, ...(flag === '--json' ? { json: true } : { fix: true }) },
    });
  }
  if (flag === '--repo') {
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`--repo needs a path. ${USAGE}`);
    }
    return parse({ argv: rest, cwd, parsed: { ...parsed, repo: resolve(cwd, value) } });
  }
  throw new Error(`Unknown doctor option: ${flag}. ${USAGE}`);
};

export const parseDoctorArgs = ({ argv, cwd }: { argv: readonly string[]; cwd: string }) =>
  parse({ argv, cwd, parsed: { repo: null, json: false, fix: false } });
