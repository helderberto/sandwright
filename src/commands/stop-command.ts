import { parseStopArgs, stopBatch, stopRun } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';
import { withRunId } from './with-run-id.ts';

export const stopCommand = async (argv: string[]) => {
  const args = parseStopArgs(argv);
  const deps = actionDeps();
  if ('batchId' in args) {
    return reportAction(await stopBatch(args, deps));
  }
  return withRunId(args, async (expanded) => reportAction(await stopRun(expanded, deps)));
};
