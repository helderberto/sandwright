import { readBaseState } from '#/merge';
import type { Landing, LandingJob } from './publish-reports.ts';

// Merged one at a time, each pull request made before the others needs main merged in first.
export const upToDate = async <J extends LandingJob>({
  landing,
  job,
}: {
  landing: Landing<J>;
  job: J;
}) => {
  if (landing.update === undefined) {
    return;
  }
  const { base, behind } = await readBaseState({ git: landing.tools.git, branch: job.branch });
  if (behind > 0) {
    await landing.update({ job, base: `origin/${base}` });
  }
};
