import { continueRun, parseContinueArgs } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';
import { withRunId } from './with-run-id.ts';

export const continueCommand = async (argv: string[]) =>
  withRunId(parseContinueArgs(argv), async (args) =>
    reportAction(await continueRun(args, actionDeps())),
  );
