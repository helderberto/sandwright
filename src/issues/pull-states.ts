import type { Exec } from '#/exec';
import type { PullState } from '#/shared';
import { isGreenDraft, type RawPull } from './green-draft.ts';

export type { PullState };

const LIMIT = '300';

const stateOf = (raw: string): PullState => {
  if (raw === 'MERGED') {
    return 'merged';
  }
  return raw === 'OPEN' ? 'open' : 'closed';
};

// The latest pull requests in a repo, so the dashboard knows which ones merged by any route, and
// which drafts wait for a person with green checks and no conflicts.
export const fetchPullStates = async (
  gh: Exec,
): Promise<{
  readonly states: Readonly<Record<string, PullState>>;
  readonly greenDrafts: readonly string[];
}> => {
  const pulls = JSON.parse(
    await gh([
      'pr',
      'list',
      '--state',
      'all',
      '--limit',
      LIMIT,
      '--json',
      'url,state,isDraft,mergeable,statusCheckRollup',
    ]),
  ) as readonly RawPull[];
  return {
    states: Object.fromEntries(pulls.map(({ url, state }) => [url, stateOf(state)])),
    greenDrafts: pulls.filter(isGreenDraft).map(({ url }) => url),
  };
};
