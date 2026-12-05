import { createRedact, redactRecord } from '#/shared';
import { UNTRUSTED_NOTICE } from './constants.ts';
import { findRun } from './find-run.ts';
import { textResult, untrusted } from './tool-result.ts';
import type { RunIdInput, ToolHandler } from './types.ts';

export const getRun: ToolHandler<RunIdInput> = async ({ input, deps }) => {
  const found = await findRun({ id: input.id, readRuns: deps.readRuns });
  if ('error' in found) {
    return found.error;
  }
  const { record } = found;
  const run = redactRecord({ record, redact: createRedact(deps.readSecrets([record.repo])) });
  return textResult({
    parts: [`Run ${run.id}, ${run.status}.`, untrusted(JSON.stringify(run, null, 2))],
    structured: { run, notice: UNTRUSTED_NOTICE },
  });
};
