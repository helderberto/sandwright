import { defaultBranch } from '#/clean';
import type { Exec } from '#/exec';

// The commits a branch has beyond the default branch, counted by git.
export const commitsAhead = async ({ git, branch }: { git: Exec; branch: string }) => {
  const base = await defaultBranch(git);
  return Number(await git(['rev-list', '--count', `${base.ref}..refs/heads/${branch}`]));
};
