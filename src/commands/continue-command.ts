import { continueRun, parseContinueArgs } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';

export const continueCommand = async (argv: string[]) => {
  return reportAction(await continueRun(parseContinueArgs(argv), actionDeps()));
};
