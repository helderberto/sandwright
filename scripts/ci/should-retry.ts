const NOT_ACQUIRED = 'was not acquired by Runner';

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
      job.conclusion === 'failure' &&
      job.annotations.some(({ message }) => message.includes(NOT_ACQUIRED)),
  );
