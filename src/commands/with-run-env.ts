import type { Job } from '#/shared';
import { runEnv } from '#/slots';

// The job with its slot's env, so a project keeps its services apart from other runs'.
// Without a slot, the job stays as it is.
export const withRunEnv = ({
  job,
  runId,
  slot,
}: {
  job: Job;
  runId: string;
  slot: number | null;
}): Job => (slot === null ? job : { ...job, env: { ...job.env, ...runEnv({ runId, slot }) } });
