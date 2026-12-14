import type { Chore } from '#/chores';
import type { Exec } from '#/exec';
import { queueSaver } from '#/queue';
import type { RunPlan, RunRecord } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { nextChoreFor } from './due-chores-for.ts';

// Saves each poll for the dashboard, with the chore due next.
export const watchQueue = ({
  plan,
  tools,
  chores,
}: {
  plan: RunPlan;
  tools: { gh: Exec; records: () => Promise<readonly RunRecord[]> };
  chores: readonly Chore[];
}) =>
  queueSaver({
    dir: MACHINE_PATHS.queuesDir,
    repo: plan.repo,
    chore: () =>
      nextChoreFor({
        chores,
        repo: plan.repo,
        label: plan.labels.chore,
        branchPrefix: plan.settings.branchPrefix,
        tools,
        now: new Date(),
      }),
  });
