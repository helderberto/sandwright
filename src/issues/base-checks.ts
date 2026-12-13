import type { Exec } from '#/exec';
import { BASE_CHECKS_QUERY, FAILED_CONCLUSIONS } from './constants.ts';
import type { RawCheck } from './failing-checks.ts';

export type BaseChecks =
  | { readonly state: 'green' }
  | { readonly state: 'red'; readonly failing: readonly string[]; readonly url: string }
  | { readonly state: 'pending' }
  | { readonly state: 'none' };

interface Rollup {
  readonly data: {
    readonly repository: {
      readonly object: {
        readonly url: string;
        readonly statusCheckRollup: {
          readonly state: string;
          readonly contexts: { readonly nodes: readonly RawCheck[] };
        } | null;
      } | null;
    };
  };
}

const nameOf = (check: RawCheck) => check.name ?? check.context ?? 'check';

const isFailed = (check: RawCheck) =>
  FAILED_CONCLUSIONS.includes(check.conclusion ?? check.state ?? '');

// A run with no conclusion yet, or a status still pending.
const isPending = (check: RawCheck) =>
  check.__typename === 'CheckRun'
    ? (check.conclusion ?? null) === null
    : check.state === 'PENDING' || check.state === 'EXPECTED';

const isIgnored = ({ check, ignore }: { check: RawCheck; ignore: readonly string[] }) =>
  ignore.some((name) =>
    name.endsWith('*') ? nameOf(check).startsWith(name.slice(0, -1)) : nameOf(check) === name,
  );

// The verdict on the checks left once the ignored ones go, or null when none is ignored.
const withoutIgnored = ({
  nodes,
  ignore,
  url,
}: {
  nodes: readonly RawCheck[];
  ignore: readonly string[];
  url: string;
}): BaseChecks | null => {
  const counted = nodes.filter((check) => !isIgnored({ check, ignore }));
  if (counted.length === nodes.length) {
    return null;
  }
  const failing = counted.filter(isFailed).map(nameOf);
  if (failing.length > 0) {
    return { state: 'red', failing, url };
  }
  return counted.some(isPending) ? { state: 'pending' } : { state: 'green' };
};

// The combined CI result of a commit, read on the host. A commit with no checks, one GitHub
// doesn't know, or an unavailable gh all count as none, so the caller checks locally. The checks
// named in ignore, such as a deploy, count for nothing.
export const fetchBaseChecks = async ({
  gh,
  sha,
  ignore = [],
}: {
  gh: Exec;
  sha: string;
  ignore?: readonly string[];
}): Promise<BaseChecks> => {
  try {
    const raw: Rollup = JSON.parse(
      await gh([
        'api',
        'graphql',
        '-f',
        `query=${BASE_CHECKS_QUERY}`,
        '-F',
        'owner={owner}',
        '-F',
        'name={repo}',
        '-f',
        `sha=${sha}`,
      ]),
    );
    const commit = raw.data.repository.object;
    const rollup = commit?.statusCheckRollup ?? null;
    if (commit === null || rollup === null) {
      return { state: 'none' };
    }
    if (rollup.state === 'SUCCESS') {
      return { state: 'green' };
    }
    const url = `${commit.url}/checks`;
    const counted = withoutIgnored({ nodes: rollup.contexts.nodes, ignore, url });
    if (counted !== null) {
      return counted;
    }
    if (rollup.state === 'PENDING' || rollup.state === 'EXPECTED') {
      return { state: 'pending' };
    }
    return { state: 'red', failing: rollup.contexts.nodes.filter(isFailed).map(nameOf), url };
  } catch {
    return { state: 'none' };
  }
};
