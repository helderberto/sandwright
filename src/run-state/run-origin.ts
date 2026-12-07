import { RUN_ORIGIN, type Job, type RunLineage, type RunOrigin, type RunResume } from '#/shared';

// The nearest cause wins: a retry of a watched issue is a retry, not a watch.
export const runOrigin = ({
  job,
  run,
}: {
  job: Pick<Job, 'issue' | 'pull'>;
  run: { watch: boolean; lineage: RunLineage | null; resume: RunResume | null };
}): RunOrigin => {
  if (run.lineage !== null) {
    return run.lineage.kind;
  }
  if (run.resume !== null) {
    return RUN_ORIGIN.resume;
  }
  if (run.watch) {
    return RUN_ORIGIN.watch;
  }
  if (job.pull !== null) {
    return RUN_ORIGIN.pr;
  }
  return job.issue === null ? RUN_ORIGIN.brief : RUN_ORIGIN.issue;
};
