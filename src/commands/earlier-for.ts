import { earlierFrom, notPassedFindings, pendingNote, runId } from '#/run-state';
import { EARLIER_END, type Earlier, type Job, type RunLineage, type RunRecord } from '#/shared';

// The run a job carries on from: the one a continue, retry or resume started from, or the run
// that made the pull request it adopts. Read before this run's record replaces it.
export const earlierFor = async ({
  job,
  lineage,
  read,
}: {
  job: Pick<Job, 'branch' | 'pull'>;
  lineage: RunLineage | null;
  read: (id: string) => Promise<RunRecord | null>;
}): Promise<Earlier | undefined> => {
  if (lineage !== null) {
    return earlierFrom(await read(lineage.runId));
  }
  return job.pull === null ? undefined : earlierFrom(await read(runId(job.branch)));
};

// Each job with what it carries on from. Read before this run's records replace them: a continue
// keeps the branch, so the id too.
export const carriedJobs = async <J extends Pick<Job, 'branch' | 'pull'>>({
  jobs,
  lineage,
  read,
}: {
  jobs: readonly J[];
  lineage: RunLineage | null;
  read: (id: string) => Promise<RunRecord | null>;
}) => {
  const continued = lineage?.kind === 'continue' ? await read(lineage.runId) : null;
  const findings = notPassedFindings(continued);
  const note = pendingNote(continued);
  return Promise.all(
    jobs.map(async (job) => {
      const earlier = await earlierFor({ job, lineage, read });
      return {
        ...job,
        findings,
        ...(earlier === undefined ? {} : { earlier }),
        ...(note === undefined ? {} : { note }),
      };
    }),
  );
};

// The attempt after the agent's plan limit stopped one. The note on the branch is newer than the
// one carried, so the runner reads that.
export const afterPlanLimit = <J extends Pick<Job, 'earlier'>>(job: J): J => ({
  ...job,
  earlier: {
    note: job.earlier?.note ?? '',
    ended: EARLIER_END.planLimit,
    failedCheck: null,
    error: null,
  },
});
