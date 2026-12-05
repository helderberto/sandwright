import { isSandwrightBranch, RUN_STATUS } from '#/shared';
import { branchState } from './branch-state.ts';
import { DEFAULT_EXTRA_ITERATIONS, LIVE_STATUSES } from './constants.ts';
import { loadRun } from './load-run.ts';
import { runArgv } from './run-argv.ts';
import { startRun } from './start-run.ts';
import type { ActionDeps, ActionResult, StartedRun } from './types.ts';

type ContinueDeps = Pick<
  ActionDeps,
  'readRecord' | 'git' | 'logsDir' | 'spawnRun' | 'fileExists' | 'now' | 'lockStart' | 'unlockStart'
>;

// A new sandwright run on the run's own branch, so the agent builds on the commits it made.
export const continueRun = async (
  { runId, iterations = DEFAULT_EXTRA_ITERATIONS }: { runId: string; iterations?: number },
  deps: ContinueDeps,
): Promise<ActionResult<StartedRun>> => {
  if (!Number.isInteger(iterations) || iterations < 1) {
    return {
      ok: false,
      reason: `Iterations must be a whole number of 1 or more, got ${iterations}`,
    };
  }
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
  // It completed, and an issue run has a pull request: another pass would only add noise.
  if (record.status === RUN_STATUS.done) {
    return {
      ok: false,
      reason: `${runId} is done: the agent said the task is complete. ${record.prUrl === null ? `To try it again from scratch: sandwright retry ${runId}` : `Its pull request: ${record.prUrl}`}`,
    };
  }
  if (!isSandwrightBranch(record.branch)) {
    return { ok: false, reason: `Branch "${record.branch}" isn't a branch sandwright made.` };
  }
  const state = await branchState({ git: deps.git(record.repo), branch: record.branch });
  if (!state.exists) {
    return {
      ok: false,
      reason: `Branch ${record.branch} is gone, so there's nothing to continue. To start over: sandwright retry ${runId}`,
    };
  }
  if (state.worktree !== null && !state.worktree.leftover) {
    return {
      ok: false,
      reason: `Branch ${record.branch} is checked out at ${state.worktree.path}, and git won't check it out twice. Switch that folder to another branch first.`,
    };
  }
  const argv = runArgv({ record, branch: record.branch, iterations });
  const started = await startRun({ record, argv, kind: 'continue', deps });
  if (!started.ok) {
    return started;
  }
  // No live run holds it: the record that would is this one, and it has ended.
  const reuse =
    state.worktree === null ? '' : ` It picks up the worktree left at ${state.worktree.path}.`;
  return {
    ...started,
    message: `Continuing ${runId} on ${record.branch} with up to ${iterations} more iterations: sandwright run started as pid ${started.pid}. Its output: ${started.logPath}${reuse}`,
  };
};
