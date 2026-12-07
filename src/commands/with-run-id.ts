import { expandRunId } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';

// Runs a command on the full id a short id or prefix names, or reports why none or many match.
export const withRunId = async <Args extends { readonly runId: string }>(
  args: Args,
  act: (expanded: Args) => Promise<number>,
): Promise<number> => {
  const found = await expandRunId(args.runId, actionDeps());
  return found.ok ? act({ ...args, runId: found.runId }) : reportAction(found);
};
