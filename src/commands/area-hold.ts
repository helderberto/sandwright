import { heldArea, type HeldArea, type Job } from '#/shared';

interface WithJob {
  readonly job: Job;
}

const areasOf = (job: Job) => job.issue?.areas ?? [];

// Holds a job while a running job's issue shares one of its areas.
export const areaHold = (item: WithJob, running: readonly WithJob[]): HeldArea | null =>
  heldArea({
    areas: areasOf(item.job),
    holders: running.flatMap(({ job }) =>
      job.issue === null ? [] : [{ number: job.issue.number, areas: areasOf(job) }],
    ),
  });
