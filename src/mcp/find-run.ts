import { RUN_ID_PATTERN } from '#/run-state';
import type { RunRecord } from '#/shared';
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
  const record = (await readRuns()).find((run) => run.id === id);
  return record === undefined
    ? { error: errorResult(`No run with id ${id}. Call list_runs to see the run ids.`) }
    : { record };
};
