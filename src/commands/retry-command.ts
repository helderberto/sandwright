import { parseRetryArgs, retryRun } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';

export const retryCommand = async (argv: string[]) => {
  return reportAction(await retryRun(parseRetryArgs(argv), actionDeps()));
};
