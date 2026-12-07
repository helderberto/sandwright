import { defaultBranch } from '#/clean';
import { ExecError, type Exec } from '#/exec';
import { MERGE_TREE_CONFLICTS } from './constants.ts';
import type { BaseState } from './types.ts';

const conflictingFiles = async ({
  git,
  base,
  branch,
}: {
  git: Exec;
  base: string;
  branch: string;
}) => {
  try {
    await git(['merge-tree', '--write-tree', '--name-only', '--no-messages', base, branch]);
    return [];
  } catch (error) {
    if (!(error instanceof ExecError) || error.exitCode !== MERGE_TREE_CONFLICTS) {
      throw error;
    }
    return error.stdout
      .split('\n')
      .slice(1)
      .filter((line) => line !== '');
  }
};

// Fetches the default branch on the host, then checks the branch against it locally.
// GitHub's own mergeability can read UNKNOWN for minutes after a merge, so it's never used.
export const readBaseState = async ({
  git,
  branch,
}: {
  git: Exec;
  branch: string;
}): Promise<BaseState> => {
  // origin/HEAD names it origin/main; the fallback, main.
  const name = (await defaultBranch(git)).name.replace(/^origin\//, '');
  const base = `refs/remotes/origin/${name}`;
  await git(['fetch', 'origin', `+refs/heads/${name}:${base}`]);
  const behind = await git(['rev-list', '--count', `${branch}..${base}`]);
  return {
    base: name,
    behind: Number(behind.trim()),
    conflicts: await conflictingFiles({ git, base, branch }),
  };
};
