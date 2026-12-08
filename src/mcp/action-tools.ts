import type { ActionResult } from '#/actions';
import { UNTRUSTED_NOTICE } from './constants.ts';
import { findRun } from './find-run.ts';
import { textResult, untrusted } from './tool-result.ts';
import type {
  BatchIdInput,
  ContinueInput,
  DiscardInput,
  McpDeps,
  RunIdInput,
  ToolResult,
  WriteToolHandler,
} from './types.ts';

// A refusal, such as stopping a run that already ended, is an answer for the agent, not a failure.
const actionResult = (result: ActionResult<object>): ToolResult =>
  textResult({
    parts: [result.ok ? result.message : `Refused: ${result.reason}`],
    structured: result,
  });

const withRun = async ({
  id,
  deps,
  act,
}: {
  id: string;
  deps: McpDeps;
  act: (runId: string) => Promise<ToolResult>;
}) => {
  const found = await findRun({ id, readRuns: deps.readRuns });
  return 'error' in found ? found.error : act(found.record.id);
};

export const stopRunTool: WriteToolHandler<RunIdInput> = ({ input, deps, actions }) =>
  withRun({
    id: input.id,
    deps,
    act: async (runId) => actionResult(await actions.stopRun({ runId })),
  });

export const stopBatchTool: WriteToolHandler<BatchIdInput> = async ({ input, actions }) =>
  actionResult(await actions.stopBatch({ batchId: input.batchId }));

export const retryRunTool: WriteToolHandler<RunIdInput> = ({ input, deps, actions }) =>
  withRun({
    id: input.id,
    deps,
    act: async (runId) => actionResult(await actions.retryRun({ runId })),
  });

export const continueRunTool: WriteToolHandler<ContinueInput> = ({ input, deps, actions }) =>
  withRun({
    id: input.id,
    deps,
    act: async (runId) =>
      actionResult(
        await actions.continueRun({
          runId,
          ...(input.iterations === undefined ? {} : { iterations: input.iterations }),
          ...(input.note === undefined ? {} : { note: input.note }),
        }),
      ),
  });

// Commit subjects come from the agent: they're fenced like the rest of its output.
export const discardRunTool: WriteToolHandler<DiscardInput> = ({ input, deps, actions }) =>
  withRun({
    id: input.id,
    deps,
    act: async (runId) => {
      const result = await actions.discardRun({ runId, confirm: input.confirm ?? false });
      if (!result.ok) {
        return actionResult(result);
      }
      return textResult({
        parts: [
          result.message,
          ...(result.commits.length === 0 ? [] : [untrusted(result.commits.join('\n'))]),
          ...(result.applied
            ? []
            : ['To delete it, call discard_run again with confirm: true, once the user agrees.']),
        ],
        structured: { ...result, notice: UNTRUSTED_NOTICE },
      });
    },
  });
