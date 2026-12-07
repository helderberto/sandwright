import { createRedact, formatCost, redactRecord, runCost } from '#/shared';
import { UNTRUSTED_NOTICE } from './constants.ts';
import { findRun } from './find-run.ts';
import { causeOf } from './run-view.ts';
import { textResult, untrusted } from './tool-result.ts';
import type { RunIdInput, ToolHandler } from './types.ts';

export const getRun: ToolHandler<RunIdInput> = async ({ input, deps }) => {
  const found = await findRun({ id: input.id, readRuns: deps.readRuns });
  if ('error' in found) {
    return found.error;
  }
  const { record } = found;
  const run = redactRecord({ record, redact: createRedact(deps.readSecrets([record.repo])) });
  const cause = causeOf(run);
  const estimatedCostUsd = runCost(run);
  const json = JSON.stringify(run, null, 2);
  return textResult({
    parts: [
      `Run ${run.id}, ${run.status}.`,
      ...(estimatedCostUsd === null
        ? []
        : [`Estimated cost: ${formatCost(estimatedCostUsd)}, at list price.`]),
      untrusted(cause === null ? json : `Cause: ${cause.title}. ${cause.action}\n${json}`),
    ],
    structured: { run, cause, estimatedCostUsd, notice: UNTRUSTED_NOTICE },
  });
};
