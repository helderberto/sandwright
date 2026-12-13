import type { Exec } from '#/exec';
import type { PullState } from '#/shared';

export type { PullState };

interface RawPull {
  readonly url: string;
  readonly state: string;
}

const LIMIT = '300';

const stateOf = (raw: string): PullState => {
  if (raw === 'MERGED') {
    return 'merged';
  }
  return raw === 'OPEN' ? 'open' : 'closed';
};

// The latest pull requests in a repo, so the dashboard knows which ones merged by any route.
export const fetchPullStates = async (gh: Exec): Promise<Readonly<Record<string, PullState>>> => {
  const pulls = JSON.parse(
    await gh(['pr', 'list', '--state', 'all', '--limit', LIMIT, '--json', 'url,state']),
  ) as readonly RawPull[];
  return Object.fromEntries(pulls.map(({ url, state }) => [url, stateOf(state)]));
};
