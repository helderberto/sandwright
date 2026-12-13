import { branchState, LIVE_STATUSES } from '#/actions';
import { defaultBranch } from '#/clean';
import type { Exec } from '#/exec';
import { RUN_STATUS, type RunRecord } from '#/shared';

const candidates = ({
  records,
  repo,
  issue,
}: {
  records: readonly RunRecord[];
  repo: string;
  issue: number;
}) =>
  records
    .filter(
      (record) =>
        record.repo === repo &&
        record.issue?.number === issue &&
        record.resolvedAt === null &&
        record.status !== RUN_STATUS.done &&
        !LIVE_STATUSES.includes(record.status),
    )
    .toSorted((a, b) => b.queuedAt.localeCompare(a.queuedAt));

// A run that was stopped or interrupted never counted its commits, so git is the one to ask.
const commitsAhead = async ({ git, branch }: { git: Exec; branch: string }) => {
  try {
    const base = await defaultBranch(git);
    return Number(await git(['rev-list', '--count', `${base.ref}..refs/heads/${branch}`]));
  } catch {
    return 0;
  }
};

// The latest run of the issue that left a branch with commits behind, and no live run holds.
// A discarded run's branch is gone, a resolved run was handled, and a done run has finished.
export const keptRun = async ({
  git,
  records,
  repo,
  issue,
}: {
  git: Exec;
  records: readonly RunRecord[];
  repo: string;
  issue: number;
}): Promise<RunRecord | null> => {
  const states = await Promise.all(
    candidates({ records, repo, issue }).map(async (record) => ({
      record,
      state: await branchState({ git, branch: record.branch }),
      ahead: await commitsAhead({ git, branch: record.branch }),
    })),
  );
  const found = states.find(
    ({ state, ahead }) =>
      state.exists && ahead > 0 && (state.worktree === null || state.worktree.leftover),
  );
  return found?.record ?? null;
};
