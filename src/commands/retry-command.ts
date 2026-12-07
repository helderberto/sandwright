import { parseRetryArgs, retryRun } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';
import { withRunId } from './with-run-id.ts';

export const retryCommand = async (argv: string[]) =>
  withRunId(parseRetryArgs(argv), async (args) => reportAction(await retryRun(args, actionDeps())));
