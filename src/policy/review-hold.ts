import type { Exec } from '#/exec';
import { fetchDefault } from '#/merge';
import { errorMessage, WAITING_FOR_HUMAN } from '#/shared';
import { readPolicy } from './read-policy.ts';
import { reviewReason } from './review-reason.ts';

// Why a finished branch waits for a person under the repo's policy, or null when it may merge.
// Anything git can't answer holds the branch: a policy that can't be read never opens the gate.
export const reviewHold = async ({
  git,
  branch,
}: {
  git: Exec;
  branch: string;
}): Promise<string | null> => {
  try {
    const base = await fetchDefault(git);
    const state = await readPolicy({ git, ref: base.ref });
    if (state.kind === 'missing') {
      return null;
    }
    const output = await git(['diff', '--name-only', '--no-renames', `${base.ref}...${branch}`]);
    const files = output.split('\n').filter((line) => line.trim() !== '');
    return reviewReason({ state, files });
  } catch (error) {
    return `${WAITING_FOR_HUMAN}the risk tiers could not be checked (${errorMessage(error)})`;
  }
};
