import type { Job } from '#/shared';
import type { RunReport } from '#/summary';
import type { Landing } from './publish-reports.ts';

type LandingJob = RunReport['job'] & Pick<Job, 'pull'>;

// Main is green unless the last check left it red: a merged revert makes it green again.
// With no check yet, main is as it stood before the batch's first merge.
export const greenAfter = async <J extends LandingJob>({
  reports,
  landing,
  job,
}: {
  reports: readonly RunReport[];
  landing: Pick<Landing<J>, 'mainWasGreen'>;
  job: J;
}) => {
  const last = reports.findLast(({ mainCheck }) => mainCheck !== undefined)?.mainCheck;
  if (last !== undefined) {
    return last.passed || typeof last.revert === 'string';
  }
  if (landing.mainWasGreen === undefined) {
    return true;
  }
  return landing.mainWasGreen({ job }).then(
    (green) => green,
    () => false,
  );
};
