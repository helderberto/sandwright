import {
  parseResolveArgs,
  parseUnresolveArgs,
  resolveRun,
  resolveRuns,
  unresolveRun,
} from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';

const resolveEach = async ({
  runIds,
  reason,
}: {
  runIds: readonly string[];
  reason: string | null;
}) => {
  const deps = actionDeps();
  const codes = await runIds.reduce<Promise<readonly number[]>>(
    async (done, runId) => [
      ...(await done),
      reportAction(await resolveRun({ runId, reason }, deps)),
    ],
    Promise.resolve([]),
  );
  return Math.max(...codes);
};

export const resolveCommand = async (argv: string[]) => {
  const args = parseResolveArgs(argv);
  if ('runIds' in args) {
    return resolveEach(args);
  }
  const deps = actionDeps();
  const selection =
    'batchId' in args
      ? { batchId: args.batchId }
      : { failedBefore: new Date(deps.now().getTime() - args.failedBeforeMs) };
  return reportAction(await resolveRuns({ selection, reason: args.reason }, deps));
};

export const unresolveCommand = async (argv: string[]) =>
  reportAction(await unresolveRun(parseUnresolveArgs(argv), actionDeps()));
