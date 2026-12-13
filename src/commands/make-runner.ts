import type { MachineConfig } from '#/config';
import { createJobRunner } from '#/runners';
import type { Exec } from '#/exec';
import type { MachineSize, RunPlan } from '#/shared';
import { checkAdopted } from './check-adopted.ts';
import { checkGates } from './check-gates.ts';
import { withPullReview } from './with-pull-review.ts';

// The runner for a batch: its runs take turns for checks and hold back while the load is high.
// An issue run's review goes on its pull request.
export const makeRunner = ({
  secrets,
  machine,
  size,
  tools,
  plan,
}: {
  secrets: Readonly<Record<string, string>>;
  machine: MachineConfig;
  size?: MachineSize;
  tools: { gh: Exec; git: Exec };
  plan: Pick<RunPlan, 'labels' | 'settings' | 'merge'>;
}) =>
  withPullReview({
    runner: checkAdopted({
      runner: createJobRunner({ secrets, gates: checkGates({ machine, size }) }),
      git: tools.git,
    }),
    tools,
    secrets: Object.values(secrets),
    labels: plan.labels,
    settings: plan.settings,
    merge: plan.merge,
  });
