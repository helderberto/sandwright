import { resolve } from 'node:path';

interface TriageArgs {
  readonly repo: string;
  readonly dryRun: boolean;
  readonly json: boolean;
}

const USAGE = 'Usage: sandwright triage [--repo <path>] [--dry-run] [--json]';

const parse = ({
  argv,
  cwd,
  parsed,
}: {
  argv: readonly string[];
  cwd: string;
  parsed: TriageArgs;
}): TriageArgs => {
  const [flag, ...rest] = argv;
  if (flag === undefined) {
    return parsed;
  }
  if (flag === '--dry-run') {
    return parse({ argv: rest, cwd, parsed: { ...parsed, dryRun: true } });
  }
  if (flag === '--json') {
    return parse({ argv: rest, cwd, parsed: { ...parsed, json: true } });
  }
  if (flag === '--repo') {
    const [value, ...after] = rest;
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`--repo needs a path. ${USAGE}`);
    }
    return parse({ argv: after, cwd, parsed: { ...parsed, repo: resolve(cwd, value) } });
  }
  throw new Error(`Unknown triage option: ${flag}. ${USAGE}`);
};

export const parseTriageArgs = ({ argv, cwd }: { argv: readonly string[]; cwd: string }) =>
  parse({ argv, cwd, parsed: { repo: cwd, dryRun: false, json: false } });
