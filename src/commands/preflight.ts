import { randomBytes } from 'node:crypto';
import { basename, dirname, join } from 'node:path';
import { branchFor } from '#/job';
import { prefixOf, type Job, type PreflightFailure } from '#/shared';

const OUTPUT_LINES = 40;
const NAME = 'preflight';

const tail = (output: string) => output.trimEnd().split('\n').slice(-OUTPUT_LINES).join('\n');

// A batch's first job, moved to its own branch and log. The repo and a random id keep the log
// apart from another repo's batch started in the same minute.
export const preflightJob = ({ job, stamp }: { job: Job; stamp: string }): Job => ({
  ...job,
  name: NAME,
  branch: branchFor({ prefix: prefixOf(job), name: NAME, stamp }),
  logPath: join(
    dirname(job.logPath),
    `${NAME}-${basename(job.repo)}-${stamp}-${randomBytes(3).toString('hex')}.log`,
  ),
});

export interface PreflightBatch {
  readonly jobs: readonly Job[];
  readonly stamp: string;
  readonly skip: boolean;
}

export interface PreflightFailed {
  readonly passed: false;
  readonly failure: PreflightFailure;
  readonly logPath: string;
}

// The run was stopped before the checks ended: no checks started, or none were left running.
export interface PreflightAborted {
  readonly passed: false;
  readonly aborted: true;
}

export type PreflightResult = { readonly passed: true } | PreflightFailed | PreflightAborted;

// A check that already fails on the base branch would fail every run: none starts.
export const passesPreflight = async ({
  batch,
  check,
  log,
}: {
  batch: PreflightBatch;
  check: (job: Job) => Promise<PreflightFailure | null>;
  log: (line: string) => void;
}): Promise<PreflightResult> => {
  const [first] = batch.jobs;
  if (batch.skip || first === undefined) {
    return { passed: true };
  }
  const job = preflightJob({ job: first, stamp: batch.stamp });
  log(`preflight  checks the base branch  log: ${job.logPath}`);
  const failure = await check(job);
  if (failure === null) {
    return { passed: true };
  }
  log(
    [
      `\`${failure.command}\` failed on the base branch, so no run started.`,
      tail(failure.output),
      'The failure is in the project or the sandbox, not in a task.',
      'Fix it on the base branch, or pass --skip-preflight if the check is flaky.',
    ].join('\n'),
  );
  return { passed: false, failure, logPath: job.logPath };
};
