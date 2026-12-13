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

const failingNames = (nodes: readonly RawCheck[]) =>
  nodes
    .filter((check) => FAILED_CONCLUSIONS.includes(check.conclusion ?? check.state ?? ''))
    .map((check) => check.name ?? check.context ?? 'check');

// The combined CI result of a commit, read on the host. A commit with no checks, one GitHub
// doesn't know, or an unavailable gh all count as none, so the caller checks locally.
export const fetchBaseChecks = async ({
  gh,
  sha,
}: {
  gh: Exec;
  sha: string;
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
    if (rollup.state === 'PENDING' || rollup.state === 'EXPECTED') {
      return { state: 'pending' };
    }
    return {
      state: 'red',
      failing: failingNames(rollup.contexts.nodes),
      url: `${commit.url}/checks`,
    };
  } catch {
    return { state: 'none' };
  }
};
