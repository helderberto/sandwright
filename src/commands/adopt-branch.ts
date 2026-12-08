import { branchState, LIVE_STATUSES } from '#/actions';
import type { Exec } from '#/exec';
import type { OpenPull } from '#/issues';
import type { RunRecord } from '#/shared';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const count = ({ n, noun }: { n: number; noun: string }) => `${n} ${noun}${n === 1 ? '' : 's'}`;

const fetchInto = async ({
  git,
  pull,
  refspec,
}: {
  git: Exec;
  pull: OpenPull;
  refspec: string;
}) => {
  try {
    await git(['fetch', 'origin', refspec]);
  } catch (error) {
    throw new Error(
      `Can't adopt PR #${pull.number}: fetching ${pull.branch} failed: ${message(error)}`,
      { cause: error },
    );
  }
};

const heldWork = async ({ git, path, branch }: { git: Exec; path: string; branch: string }) => {
  const [status, unpushed] = await Promise.all([
    git(['-C', path, 'status', '--porcelain', '--untracked-files=no']),
    git(['-C', path, 'rev-list', '--count', `origin/${branch}..HEAD`]),
  ]);
  const changes = status.split('\n').filter((line) => line.trim() !== '').length;
  const commits = Number(unpushed.trim());
  return [
    ...(changes > 0 ? [count({ n: changes, noun: 'uncommitted change' })] : []),
    ...(commits > 0 ? [count({ n: commits, noun: 'unpushed commit' })] : []),
  ].join(' and ');
};

// A run left its worktree on the branch, and git won't fetch into a checked-out branch.
// The worktree is reused, caught up to the remote, unless it holds work the remote lacks.
const catchUpLeftover = async ({
  git,
  pull,
  path,
}: {
  git: Exec;
  pull: OpenPull;
  path: string;
}) => {
  const { branch } = pull;
  await fetchInto({ git, pull, refspec: `+refs/heads/${branch}:refs/remotes/origin/${branch}` });
  const held = await heldWork({ git, path, branch });
  if (held !== '') {
    throw new Error(
      `Can't adopt PR #${pull.number}: ${branch} sits in the leftover worktree ${path}, which holds ${held}. Commit and push it, or remove the worktree: git worktree remove --force ${path}`,
    );
  }
  await git(['-C', path, 'merge', '--ff-only', '-q', `origin/${branch}`]);
};

// The run works on the pull request's own branch, so the host needs it locally first.
export const adoptBranch = async ({
  git,
  pull,
  records,
}: {
  git: Exec;
  pull: OpenPull;
  records: () => Promise<readonly RunRecord[]>;
}) => {
  const live = (await records()).find(
    (record) => record.branch === pull.branch && LIVE_STATUSES.includes(record.status),
  );
  if (live !== undefined) {
    throw new Error(
      `Can't adopt PR #${pull.number}: run ${live.id} is ${live.status} on ${pull.branch}. Wait for it to end, or stop it: sandwright stop ${live.id}`,
    );
  }
  const { worktree } = await branchState({ git, branch: pull.branch });
  if (worktree === null) {
    return fetchInto({ git, pull, refspec: `${pull.branch}:${pull.branch}` });
  }
  if (!worktree.leftover) {
    throw new Error(
      `Can't adopt PR #${pull.number}: ${pull.branch} is checked out at ${worktree.path}. Switch that folder to another branch first.`,
    );
  }
  return catchUpLeftover({ git, pull, path: worktree.path });
};
