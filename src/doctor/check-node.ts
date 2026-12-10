import { fail, ok, warn } from './result.ts';
import type { CheckResult } from './types.ts';

const ID = 'node';
const LABEL = 'Node';

const parts = (version: string) => {
  const match = version.match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  return match ? [match[1], match[2], match[3]].map((part) => Number(part ?? 0)) : null;
};

const compare = (a: readonly number[], b: readonly number[]): number => {
  const [head = 0, ...rest] = a;
  const [other = 0, ...others] = b;
  if (head !== other || (rest.length === 0 && others.length === 0)) {
    return head - other;
  }
  return compare(rest, others);
};

// Reads the `>=X.Y.Z` form package.json uses; null for any other range.
export const meetsEngine = ({ version, engine }: { version: string; engine: string }) => {
  const minimum = engine.trim().match(/^>=\s*(\S+)$/);
  const have = parts(version);
  const need = minimum?.[1] === undefined ? null : parts(minimum[1]);
  if (have === null || need === null) {
    return null;
  }
  return compare(have, need) >= 0;
};

export const checkNode = ({
  version,
  engine,
}: {
  version: string;
  engine: string | null;
}): CheckResult => {
  const meets = engine === null ? null : meetsEngine({ version, engine });
  if (meets === null) {
    return warn({
      id: ID,
      label: LABEL,
      detail: `${version}, but sandwright's package.json names no Node range it can read`,
      fix: 'reinstall sandwright: git pull && pnpm install --frozen-lockfile',
    });
  }
  if (!meets) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `${version} is too old: sandwright needs ${engine}`,
      fix: `install Node ${engine?.replace('>=', '')} or later`,
    });
  }
  return ok({ id: ID, label: LABEL, detail: version });
};
