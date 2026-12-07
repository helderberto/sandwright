import type { Exec } from '#/exec';
import type { RunRecord } from '#/shared';
import { summarizeWork, type WorkSummary } from './summarize-work.ts';

const COMMIT_ID = /^[0-9a-f]{4,64}$/;
const DIFF_FLAGS = ['--no-color', '--no-ext-diff', '--no-textconv'];

export interface RunWork extends WorkSummary {
  readonly baseBranch: string;
}

// The run's commits and changes since the commit it started from. Null when git can't tell.
export const readWork = async ({
  git,
  run,
}: {
  git: Exec;
  run: Pick<RunRecord, 'branch' | 'base'>;
}): Promise<RunWork | null> => {
  if (run.base === null || !COMMIT_ID.test(run.base.sha)) {
    return null;
  }
  // Under refs/heads/, so a branch name can never pass as an option.
  const ref = `refs/heads/${run.branch}`;
  try {
    const [log, numstat] = await Promise.all([
      git(['log', '--no-color', '--reverse', '--format=%h %s', `${run.base.sha}..${ref}`, '--']),
      git(['diff', ...DIFF_FLAGS, '--numstat', `${run.base.sha}...${ref}`, '--']),
    ]);
    return { baseBranch: run.base.branch, ...summarizeWork({ log, numstat }) };
  } catch {
    return null;
  }
};
