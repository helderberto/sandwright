const NOT_ACQUIRED = 'was not acquired by Runner';
// GitHub marks a job that never got a runner as cancelled, sometimes as failed.
const UNFINISHED = ['failure', 'cancelled'];

interface Job {
  readonly conclusion: string | null;
  readonly annotations: readonly { readonly message: string }[];
}

// A job that never got a runner failed for the platform, not for the code: rerun it once.
export const shouldRetry = ({
  runAttempt,
  jobs,
}: {
  readonly runAttempt: number;
  readonly jobs: readonly Job[];
}): boolean =>
  runAttempt === 1 &&
  jobs.some(
    (job) =>
      UNFINISHED.includes(job.conclusion ?? '') &&
      job.annotations.some(({ message }) => message.includes(NOT_ACQUIRED)),
  );
