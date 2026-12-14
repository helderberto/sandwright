import { continueRun, hasBlockedRun } from '#/actions';
import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { actionDeps } from './action-deps.ts';
import { continueBlocked } from './continue-blocked.ts';

// Continues the runs on this machine whose blocked issue a writer answered.
export const checkReplies =
  ({ gh, labels }: { gh: Exec; labels: LabelNames }) =>
  () => {
    const deps = actionDeps();
    return continueBlocked({
      gh,
      labels,
      runs: {
        issueOf: async (runId) => (await deps.readRecord(runId))?.issue?.number ?? null,
        hasBlockedRun: async (issue) => hasBlockedRun({ records: await deps.readRecords(), issue }),
        resume: (reply) => continueRun(reply, deps),
      },
      log: console.log,
      warn: console.warn,
    });
  };
