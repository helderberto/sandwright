import { parseStopArgs, stopBatch, stopRun } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';

export const stopCommand = async (argv: string[]) => {
  const args = parseStopArgs(argv);
  const deps = actionDeps();
  return reportAction('batchId' in args ? await stopBatch(args, deps) : await stopRun(args, deps));
};
