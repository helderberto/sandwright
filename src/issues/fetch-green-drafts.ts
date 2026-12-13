import type { Exec } from '#/exec';
import { isGreenDraft, type RawPull } from './green-draft.ts';

const LIMIT = '300';

// The drafts that wait for a person with green checks and no conflicts. The checks and the
// mergeability are their own read, so a failure of it costs only this list. The previous answer
// settles a pull request GitHub hasn't worked out the mergeability of yet.
export const fetchGreenDrafts = async ({
  gh,
  previous,
}: {
  gh: Exec;
  previous: readonly string[];
}): Promise<readonly string[]> => {
  const pulls = JSON.parse(
    await gh([
      'pr',
      'list',
      '--state',
      'open',
      '--draft',
      '--limit',
      LIMIT,
      '--json',
      'url,state,isDraft,mergeable,statusCheckRollup',
    ]),
  ) as readonly RawPull[];
  return pulls.filter((pull) => isGreenDraft(pull, previous)).map(({ url }) => url);
};
