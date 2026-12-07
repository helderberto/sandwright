import type { Exec } from '#/exec';
import { readBaseState } from '#/merge';
import type { Runner } from '#/shared';

// An adopted run the agent called complete still fails while its pull request conflicts:
// the agent can't see the remote, so it may believe there is nothing to merge.
export const checkAdopted =
  ({ runner, git }: { runner: Runner; git: Exec }): Runner =>
  async (job, context) => {
    const outcome = await runner(job, context);
    if (job.pull === null || !outcome.completed) {
      return outcome;
    }
    const { base, conflicts } = await readBaseState({ git, branch: job.branch });
    if (conflicts.length > 0) {
      throw new Error(`PR still conflicts with ${base}: ${conflicts.join(', ')}`);
    }
    return outcome;
  };
