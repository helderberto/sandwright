import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseRevertArgs, revertRun } from '#/actions';
import { createExec } from '#/exec';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';
import { withRunId } from './with-run-id.ts';

export const revertCommand = async (argv: string[]) =>
  withRunId(parseRevertArgs(argv), async ({ runId }) => {
    const deps = actionDeps();
    const workDir = join(await mkdtemp(join(tmpdir(), 'sandwright-revert-')), 'worktree');
    return reportAction(
      await revertRun(
        { runId },
        { ...deps, gh: (repo) => createExec({ bin: 'gh', cwd: repo }), workDir },
      ),
    );
  });
