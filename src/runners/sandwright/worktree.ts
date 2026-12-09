import { existsSync } from 'node:fs';
import { appendFile, cp, mkdir, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { worktreeOf, type Job } from '#/shared';
import { branchFolders, gitMounts, type GitMounts } from './git-mounts.ts';

export interface Worktree {
  readonly path: string;
  readonly git: GitMounts;
  // What this call made, so a failed setup removes it and a reused worktree stays.
  readonly made: { readonly worktree: boolean; readonly branch: boolean };
}

const branchExists = async ({ repo, branch }: { repo: string; branch: string }) => {
  try {
    await createHostGit(repo)(['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`]);
    return true;
  } catch {
    return false;
  }
};

const pathOf = async ({ repo, args }: { repo: string; args: readonly string[] }) =>
  realpath((await createHostGit(repo)(['rev-parse', '--path-format=absolute', ...args])).trim());

const copyIn = ({ job, path }: { job: Job; path: string }) =>
  Promise.all(
    job.copyToWorktree
      .filter((file) => existsSync(join(job.repo, file)))
      .map((file) =>
        cp(join(job.repo, file), join(path, file), { recursive: true, verbatimSymlinks: true }),
      ),
  );

// The job's branch checked out in its own worktree, on the host: nothing in the sandbox reaches GitHub or other worktrees.
export const openWorktree = async (job: Job): Promise<Worktree> => {
  const expected = worktreeOf(job);
  const madeWorktree = !existsSync(expected);
  const madeBranch = madeWorktree && !(await branchExists(job));
  if (madeWorktree) {
    await createHostGit(job.repo)(
      madeBranch
        ? ['worktree', 'add', '-b', job.branch, expected]
        : ['worktree', 'add', expected, job.branch],
    );
    await copyIn({ job, path: expected });
  }
  const path = await realpath(expected);
  const gitDir = await pathOf({ repo: path, args: ['--git-dir'] });
  const commonDir = await pathOf({ repo: path, args: ['--git-common-dir'] });
  // A file git never creates itself, so the sandbox can bind it read-only before the agent could plant one.
  await appendFile(join(gitDir, 'config.worktree'), '');
  // The folders the agent may write must exist before the sandbox binds them.
  await Promise.all(
    branchFolders(job.branch).map((folder) => mkdir(join(commonDir, folder), { recursive: true })),
  );
  return {
    path,
    git: gitMounts({ worktree: path, commonDir, gitDir, branch: job.branch }),
    made: { worktree: madeWorktree, branch: madeBranch },
  };
};

// Removes a worktree with nothing uncommitted. The branch and its commits stay.
export const closeWorktree = async ({ job, path }: { job: Job; path: string }) => {
  const git = createHostGit(path);
  if ((await git(['status', '--porcelain'])).trim() === '') {
    await createHostGit(job.repo)(['worktree', 'remove', '--force', path]);
  }
};

// Takes back what a failed setup made: the worktree, and the branch when it was new.
export const discardWorktree = async ({ job, worktree }: { job: Job; worktree: Worktree }) => {
  const git = createHostGit(job.repo);
  if (worktree.made.worktree) {
    await git(['worktree', 'remove', '--force', worktree.path]);
  }
  if (worktree.made.branch) {
    await git(['branch', '-D', job.branch]);
  }
};
