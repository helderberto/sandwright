import { existsSync } from 'node:fs';
import { appendFile, cp, mkdir, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { legacyWorktreeOf, worktreeOf, type Job } from '#/shared';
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

const headOf = async (folder: string) =>
  (await createHostGit(folder)(['symbolic-ref', '-q', 'HEAD']).catch(() => '')).trim();

const midRebase = async (folder: string) => {
  const git = createHostGit(folder);
  const paths = await Promise.all(
    ['rebase-merge', 'rebase-apply'].map(async (name) =>
      (await git(['rev-parse', '--path-format=absolute', '--git-path', name])).trim(),
    ),
  );
  return paths.some((path) => existsSync(path));
};

// A folder holds the job's branch, or is detached in the middle of a rebase of it.
const holdsBranch = async ({ folder, branch }: { folder: string; branch: string }) => {
  const head = await headOf(folder);
  return head === `refs/heads/${branch}` || (head === '' && (await midRebase(folder)));
};

// The older folder, if it holds the job's branch. Its name could not tell two branches apart.
const olderFolder = async (job: Job) => {
  const folder = legacyWorktreeOf(job);
  return existsSync(folder) && (await holdsBranch({ folder, branch: job.branch })) ? folder : null;
};

const checkedOutIn = async (folder: string) => (await headOf(folder)).replace('refs/heads/', '');

// The job's branch checked out in its own worktree, on the host: nothing in the sandbox reaches GitHub or other worktrees.
export const openWorktree = async (job: Job): Promise<Worktree> => {
  const expected = (await olderFolder(job)) ?? worktreeOf(job);
  const madeWorktree = !existsSync(expected);
  if (!madeWorktree && !(await holdsBranch({ folder: expected, branch: job.branch }))) {
    throw new Error(
      `${expected} has ${(await checkedOutIn(expected)) || 'no branch'} checked out, not ${job.branch}. Remove the folder with sandwright clean, or git worktree remove it.`,
    );
  }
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
// Best effort: a worktree that won't go stays, with a line in the run log, and the run still ends with its result.
export const closeWorktree = async ({ job, path }: { job: Job; path: string }) => {
  try {
    const git = createHostGit(path);
    if ((await git(['status', '--porcelain'])).trim() === '') {
      await createHostGit(job.repo)(['worktree', 'remove', '--force', path]);
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    await appendFile(job.logPath, `\nsandwright: kept the worktree ${path}: ${reason}\n`).catch(
      () => {},
    );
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
