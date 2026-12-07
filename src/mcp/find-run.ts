import { RUN_ID_PATTERN } from '#/run-state';
import { matchRunId, shortRunId, type RunRecord } from '#/shared';
import { errorResult } from './tool-result.ts';
import type { McpDeps, ToolResult } from './types.ts';

export type FoundRun = { readonly record: RunRecord } | { readonly error: ToolResult };

export const findRun = async ({
  id,
  readRuns,
}: {
  id: string;
  readRuns: McpDeps['readRuns'];
}): Promise<FoundRun> => {
  if (!RUN_ID_PATTERN.test(id)) {
    return {
      error: errorResult(
        'That is not a run id: use letters, digits, dots, dashes and underscores, as list_runs shows them.',
      ),
    };
  }
  const matches = matchRunId({ records: await readRuns(), id });
  const [record] = matches;
  if (record === undefined) {
    return { error: errorResult(`No run with id ${id}. Call list_runs to see the run ids.`) };
  }
  if (matches.length > 1) {
    const listed = matches.map((run) => `${shortRunId(run.id)} ${run.id}`).join(', ');
    return {
      error: errorResult(`${id} matches ${matches.length} runs: ${listed}. Give more of the id.`),
    };
  }
  return { record };
};
