import type { Exec } from '#/exec';
import { ACTIONS_JOB } from './constants.ts';
import type { RawCheck } from './failing-checks.ts';

interface JobFacts {
  readonly steps: number;
  readonly attempt: number;
}

const readJob = async ({ gh, job }: { gh: Exec; job: string }): Promise<JobFacts> =>
  JSON.parse(
    await gh([
      'api',
      `repos/{owner}/{repo}/actions/jobs/${job}`,
      '--jq',
      '{steps: (.steps | length), attempt: .run_attempt}',
    ]),
  );

// A job cancelled before it started a step never got a runner. Its first attempt gets one rerun.
export const rerunUnstarted = async ({
  gh,
  check,
}: {
  gh: Exec;
  check: RawCheck;
}): Promise<boolean> => {
  const job = check.detailsUrl?.match(ACTIONS_JOB)?.[1];
  if (check.conclusion !== 'CANCELLED' || job === undefined) {
    return false;
  }
  try {
    const { steps, attempt } = await readJob({ gh, job });
    if (steps > 0 || attempt > 1) {
      return false;
    }
    await gh(['run', 'rerun', '--job', job]);
    return true;
  } catch {
    return false;
  }
};
