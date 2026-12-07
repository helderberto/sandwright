import { continueRun } from '#/actions';
import type { Exec } from '#/exec';
import { actionDeps } from './action-deps.ts';
import { continueBlocked } from './continue-blocked.ts';

// Continues the runs on this machine whose blocked issue a writer answered.
export const checkReplies = (gh: Exec) => () => {
  const deps = actionDeps();
  return continueBlocked({
    gh,
    runs: {
      issueOf: async (runId) => (await deps.readRecord(runId))?.issue?.number ?? null,
      resume: (reply) => continueRun(reply, deps),
    },
    log: console.log,
    warn: console.warn,
  });
};
