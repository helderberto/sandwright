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
    fixMain,
  }: {
    checkMain: (job: Job) => Promise<PreflightFailure | null>;
    // Opens a pull request that reverts the run's merge, merges it, and resolves to its url.
    revert: (runId: string) => Promise<string>;
    gh: Exec;
    secrets: readonly string[];
    // Opens the fix-main issue when main stays red unreverted, and closes it when main is green.
    fixMain?: {
      readonly red: (failure: { command: string; output: string }) => Promise<void>;
      readonly green: () => Promise<void>;
    };
  }): MainGreen =>
  async ({ runId, job, wasGreen }) => {
    const result = await keepMainGreen(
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
    if (result.passed) {
      await fixMain?.green();
    } else if (result.held !== undefined && result.failed !== undefined) {
      await fixMain?.red(result.failed);
    }
    return result;
  };
