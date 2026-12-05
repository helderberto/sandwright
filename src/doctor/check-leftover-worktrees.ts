import { warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

// Silent when there are none, so a tidy repo's report stays short. Silent too when it can't count:
// the project check already reports a folder that isn't a git repo.
export const checkLeftoverWorktrees = async ({
  repo,
  runsDir,
  countLeftoverWorktrees,
}: Pick<DoctorDeps, 'countLeftoverWorktrees'> & {
  repo: string;
  runsDir: string;
}): Promise<readonly CheckResult[]> => {
  const count = await countLeftoverWorktrees({ repo, runsDir }).catch(() => 0);
  if (count === 0) {
    return [];
  }
  return [
    warn({
      id: 'leftover-worktrees',
      label: 'Leftover worktrees',
      detail: `${count} under .sandcastle/worktrees/ not used by a running run`,
      fix: 'sandwright clean',
    }),
  ];
};
