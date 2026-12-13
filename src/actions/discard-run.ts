import { defaultBranch } from '#/clean';
import type { Exec } from '#/exec';
import { isSandwrightBranch, prefixOf } from '#/shared';
import { branchState } from './branch-state.ts';
import { LIVE_STATUSES } from './constants.ts';
import { loadRun } from './load-run.ts';
import type { ActionDeps, ActionResult, Discarded } from './types.ts';

const lines = (output: string) => output.split('\n').filter((line) => line.trim() !== '');

const commitsAhead = async ({ git, branch }: { git: Exec; branch: string }) => {
  const base = await defaultBranch(git);
  return {
    base: base.name,
    commits: lines(await git(['log', '--format=%h %s', `${base.ref}..refs/heads/${branch}`])),
  };
};

const plural = (count: number) => (count === 1 ? '1 commit' : `${count} commits`);

// Deletes the run's local branch, unmerged work and all, and its record. Only with confirm.
export const discardRun = async (
  { runId, confirm = false }: { runId: string; confirm?: boolean },
  deps: Pick<ActionDeps, 'readRecord' | 'removeRecord' | 'endComment' | 'git'>,
): Promise<ActionResult<Discarded>> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  if (LIVE_STATUSES.includes(record.status)) {
    return {
      ok: false,
      reason: `${runId} is still ${record.status}. Stop it first: sandwright stop ${runId}`,
    };
  }
  if (!isSandwrightBranch({ branch: record.branch, prefix: prefixOf(record) })) {
    return {
      ok: false,
      reason: `Branch "${record.branch}" isn't a branch sandwright made, so it isn't deleted.`,
    };
  }
  const git = deps.git(record.repo);
  const state = await branchState({ git, branch: record.branch });
  if (!state.exists) {
    if (!confirm) {
      return {
        ok: true,
        applied: false,
        commits: [],
        message: `Branch ${record.branch} is already gone. Would delete the run record. Nothing was changed: confirm to delete.`,
      };
    }
    await deps.removeRecord(runId);
    await deps.endComment({ record, discarded: true });
    return {
      ok: true,
      applied: true,
      commits: [],
      message: `Branch ${record.branch} was already gone. Deleted the run record.`,
    };
  }
  const { worktree } = state;
  if (worktree !== null && !worktree.leftover) {
    return {
      ok: false,
      reason: `Branch ${record.branch} is checked out at ${worktree.path}. Switch that folder to another branch first.`,
    };
  }
  if (
    worktree !== null &&
    lines(await git(['-C', worktree.path, 'status', '--porcelain'])).length > 0
  ) {
    return {
      ok: false,
      reason: `${worktree.path} has uncommitted changes. Look at them, then run sandwright clean --force to remove the worktree, and discard again.`,
    };
  }
  const ahead = await commitsAhead({ git, branch: record.branch }).catch((error: unknown) =>
    error instanceof Error ? error : new Error(String(error)),
  );
  if (ahead instanceof Error) {
    return {
      ok: false,
      reason: `Couldn't count what would be lost, so nothing was deleted: ${ahead.message}`,
    };
  }
  const { base, commits } = ahead;
  const what = `branch ${record.branch}, with ${plural(commits.length)} not on ${base},${worktree === null ? '' : ` its leftover worktree at ${worktree.path},`} and its run record`;
  if (!confirm) {
    return {
      ok: true,
      applied: false,
      commits,
      message: `Would delete ${what}. Nothing was changed: confirm to delete. Remote branches are never touched.`,
    };
  }
  if (worktree !== null) {
    await git(['worktree', 'remove', worktree.path]);
  }
  await git(['branch', '-D', record.branch]);
  await deps.removeRecord(runId);
  await deps.endComment({ record, discarded: true });
  return {
    ok: true,
    applied: true,
    commits,
    message: `Deleted ${what}. Remote branches, and any pull request, are untouched.`,
  };
};
