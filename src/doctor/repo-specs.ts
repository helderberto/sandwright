import type { MachineConfig } from '#/config';
import { checkLabels } from './check-labels.ts';
import { checkLeftoverWorktrees } from './check-leftover-worktrees.ts';
import { checkPolicy } from './check-policy.ts';
import { checkStacks } from './check-stacks.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

interface RepoSpec {
  readonly id: string;
  readonly label: string;
  readonly optional: boolean;
  readonly run: () => Promise<CheckResult | readonly CheckResult[]>;
}

// The optional checks of the repo doctor runs in: its stacks, leftover worktrees, labels and risk tiers.
export const repoSpecs = ({
  deps,
  repo,
  runsDir,
  machine,
}: {
  deps: DoctorDeps;
  repo: string;
  runsDir: string;
  machine: MachineConfig | null;
}): readonly RepoSpec[] => [
  {
    id: 'stacks',
    label: 'Stacks',
    optional: true,
    run: () => checkStacks({ ...deps, repo, machine }),
  },
  {
    id: 'leftover-worktrees',
    label: 'Leftover worktrees',
    optional: true,
    run: () => checkLeftoverWorktrees({ ...deps, repo, runsDir }),
  },
  { id: 'labels', label: 'Labels', optional: true, run: () => checkLabels({ ...deps, repo }) },
  { id: 'policy', label: 'Risk tiers', optional: false, run: () => checkPolicy({ ...deps, repo }) },
];
