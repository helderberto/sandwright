import { ExecError, type Exec } from '#/exec';
import { MERGE_TREE_CONFLICTS } from './constants.ts';
import { fetchDefault } from './fetch-default.ts';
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

// Checks the branch against a default branch fetched already, without touching the network.
export const compareWithBase = async ({
  git,
  base,
  branch,
}: {
  git: Exec;
  base: { name: string; ref: string };
  branch: string;
}): Promise<BaseState> => {
  const behind = await git(['rev-list', '--count', `${branch}..${base.ref}`]);
  return {
    base: base.name,
    behind: Number(behind.trim()),
    conflicts: await conflictingFiles({ git, base: base.ref, branch }),
  };
};

// Fetches the default branch on the host, then checks the branch against it locally.
// GitHub's own mergeability can read UNKNOWN for minutes after a merge, so it's never used.
export const readBaseState = async ({
  git,
  branch,
}: {
  git: Exec;
  branch: string;
}): Promise<BaseState> => compareWithBase({ git, base: await fetchDefault(git), branch });
