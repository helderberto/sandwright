import { discardRun, parseDiscardArgs } from '#/actions';
import { actionDeps } from './action-deps.ts';
import { reportAction } from './report-action.ts';
import { withRunId } from './with-run-id.ts';

export const discardCommand = async (argv: string[]) =>
  withRunId(parseDiscardArgs(argv), async ({ runId, yes }) => {
    const result = await discardRun({ runId, confirm: yes }, actionDeps());
    const code = reportAction(result);
    if (result.ok && !result.applied) {
      result.commits.forEach((commit) => console.log(`  ${commit}`));
      console.log(`Run sandwright discard ${runId} --yes to delete.`);
    }
    return code;
  });
