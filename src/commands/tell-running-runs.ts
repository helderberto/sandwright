import type { Exec } from '#/exec';
import { readMergedChange } from '#/issues';
import { writeMainChange } from '#/main-notes';
import { RUN_STATUS, type Job, type RunRecord } from '#/shared';

// Once a pull request merges, each other run still working in the repo gets its changed files
// for its next prompt.
export const tellRunningRuns = async ({
  gh,
  dir,
  records,
  merged: { job, pr },
}: {
  gh: Exec;
  dir: string;
  records: () => Promise<readonly RunRecord[]>;
  merged: { job: Pick<Job, 'repo' | 'branch'>; pr: string };
}) => {
  const running = (await records()).filter(
    (record) =>
      record.status === RUN_STATUS.running &&
      record.repo === job.repo &&
      record.branch !== job.branch,
  );
  if (running.length === 0) {
    return;
  }
  await writeMainChange({
    dir,
    runIds: running.map(({ id }) => id),
    change: await readMergedChange({ gh, url: pr }),
  });
};
