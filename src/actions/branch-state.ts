import { basename, dirname } from 'node:path';
import { parseWorktreeList } from '#/clean';
import type { Exec } from '#/issues';

export interface BranchState {
  readonly exists: boolean;
  // Where the branch is checked out, if anywhere. A leftover is a worktree Sandcastle made.
  readonly worktree: { readonly path: string; readonly leftover: boolean } | null;
}

// Sandcastle keeps each run's worktree in <repo>/.sandcastle/worktrees/<branch with - for />.
const isSandcastleWorktree = (path: string) =>
  basename(dirname(path)) === 'worktrees' && basename(dirname(dirname(path))) === '.sandcastle';

export const branchState = async ({
  git,
  branch,
}: {
  git: Exec;
  branch: string;
}): Promise<BranchState> => {
  const [exists, listed] = await Promise.all([
    git(['rev-parse', '--verify', '-q', `refs/heads/${branch}`]).then(
      () => true,
      () => false,
    ),
    git(['worktree', 'list', '--porcelain']),
  ]);
  const holder = parseWorktreeList(listed).find((entry) => entry.branch === branch);
  return {
    exists,
    worktree:
      holder === undefined
        ? null
        : { path: holder.path, leftover: isSandcastleWorktree(holder.path) },
  };
};
