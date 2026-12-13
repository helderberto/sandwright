import type { Exec } from '#/exec';
import type { PullState } from '#/shared';

export type { PullState };

const LIMIT = '300';

const stateOf = (raw: string): PullState => {
  if (raw === 'MERGED') {
    return 'merged';
  }
  return raw === 'OPEN' ? 'open' : 'closed';
};

// The latest pull requests in a repo, so the dashboard knows which ones merged by any route. The
// checks are not asked here: a slow or failing read of them must not hide a merge.
export const fetchPullStates = async (gh: Exec): Promise<Readonly<Record<string, PullState>>> => {
  const pulls = JSON.parse(
    await gh(['pr', 'list', '--state', 'all', '--limit', LIMIT, '--json', 'url,state']),
  ) as readonly { readonly url: string; readonly state: string }[];
  return Object.fromEntries(pulls.map(({ url, state }) => [url, stateOf(state)]));
};
