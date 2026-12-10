import { appendFile } from 'node:fs/promises';
import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import type { Runner, Settings } from '#/shared';
import { reviewOnPull } from './review-on-pull.ts';

// Gives an issue run the host's review on its pull request. A run with no issue has none to open.
export const withPullReview =
  ({
    runner,
    tools,
    secrets,
    labels,
    settings,
    merge,
  }: {
    runner: Runner;
    tools: { gh: Exec; git: Exec };
    secrets: readonly string[];
    labels: LabelNames;
    settings: Settings;
    merge: boolean;
  }): Runner =>
  (job, context) =>
    runner(
      job,
      job.issue === null
        ? context
        : {
            ...context,
            postReview: reviewOnPull({
              job,
              tools,
              secrets,
              labels,
              settings,
              merge,
              log: (text) => void appendFile(job.logPath, text).catch(() => {}),
            }),
          },
    );
