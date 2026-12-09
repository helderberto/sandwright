import { isSandwrightBranch, prefixOf, RUN_STATUS } from '#/shared';
import { branchState } from './branch-state.ts';
import { DEFAULT_EXTRA_ITERATIONS, LIVE_STATUSES, NOTE_CAP } from './constants.ts';
import { loadRun } from './load-run.ts';
import { runArgv } from './run-argv.ts';
import { startRun } from './start-run.ts';
import type { ActionDeps, ActionResult, StartedRun } from './types.ts';

type ContinueDeps = Pick<
  ActionDeps,
  | 'readRecord'
  | 'writeRecord'
  | 'git'
  | 'logsDir'
  | 'spawnRun'
  | 'fileExists'
  | 'now'
  | 'lockStart'
  | 'unlockStart'
>;

const noteRefusal = (note: string | undefined): string | null => {
  if (note === undefined) {
    return null;
  }
  const text = note.trim();
  if (text === '') {
    return 'The note is empty. Leave out --note to continue without one.';
  }
  return text.length > NOTE_CAP
    ? `The note has ${text.length} characters, over the cap of ${NOTE_CAP}. Shorten it.`
    : null;
};

// A new sandwright run on the run's own branch, so the agent builds on the commits it made.
export const continueRun = async (
  {
    runId,
    iterations = DEFAULT_EXTRA_ITERATIONS,
    note,
    from,
  }: { runId: string; iterations?: number; note?: string; from?: string },
  deps: ContinueDeps,
): Promise<ActionResult<StartedRun>> => {
  if (!Number.isInteger(iterations) || iterations < 1) {
    return {
      ok: false,
      reason: `Iterations must be a whole number of 1 or more, got ${iterations}`,
    };
  }
  const refused = noteRefusal(note);
  if (refused !== null) {
    return { ok: false, reason: refused };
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
  if (!isSandwrightBranch({ branch: record.branch, prefix: prefixOf(record) })) {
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
  // The run it starts reads the note from this record, before its own record replaces it.
  if (note !== undefined) {
    await deps.writeRecord({
      ...record,
      note: {
        text: note.trim(),
        addedAt: deps.now().toISOString(),
        ...(from === undefined ? {} : { from }),
      },
    });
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
    message: `Continuing ${runId} on ${record.branch} with up to ${iterations} more iterations${note === undefined ? '' : ', with your note'}: sandwright run started as pid ${started.pid}. Its output: ${started.logPath}${reuse}`,
  };
};
