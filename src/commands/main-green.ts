import type { Exec } from '#/exec';
import { reopenIssue } from '#/issues';
import { keepMainGreen } from '#/merge';
import type { Job, PreflightFailure } from '#/shared';
import type { MainGreen } from './main-check-for.ts';

// Everything sandwright merges is its own merge: a person's is never reached from here.
export const mainGreenFor =
  ({
    checkMain,
    revert,
    gh,
    secrets,
  }: {
    checkMain: (job: Job) => Promise<PreflightFailure | null>;
    // Opens a pull request that reverts the run's merge, merges it, and resolves to its url.
    revert: (runId: string) => Promise<string>;
    gh: Exec;
    secrets: readonly string[];
  }): MainGreen =>
  ({ runId, job, wasGreen }) =>
    keepMainGreen(
      { by: 'sandwright', wasGreen },
      {
        check: () => checkMain(job),
        revert: () => revert(runId),
        reopen: async ({ failure, revert: url }) => {
          if (job.issue !== null) {
            await reopenIssue({ gh, run: { issue: job.issue, failure, revert: url, secrets } });
          }
        },
      },
    );
