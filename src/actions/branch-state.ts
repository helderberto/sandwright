import { basename, dirname } from 'node:path';
import { parseWorktreeList } from '#/clean';
import type { Exec } from '#/exec';

export interface BranchState {
  readonly exists: boolean;
  // Where the branch is checked out, if anywhere. A leftover is a worktree a run made.
  readonly worktree: { readonly path: string; readonly leftover: boolean } | null;
}

// Each run's worktree sits in <repo>/.sandwright/worktrees/<branch with - for />, or in .sandcastle/ if an older version made it.
const isRunWorktree = (path: string) =>
  basename(dirname(path)) === 'worktrees' &&
  ['.sandwright', '.sandcastle'].includes(basename(dirname(dirname(path))));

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
      holder === undefined ? null : { path: holder.path, leftover: isRunWorktree(holder.path) },
  };
};
