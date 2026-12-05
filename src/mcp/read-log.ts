import { LOG_LINES } from '#/dashboard';
import { UNTRUSTED_NOTICE } from './constants.ts';
import { findRun } from './find-run.ts';
import { errorResult, textResult, untrusted } from './tool-result.ts';
import type { ReadLogInput, ToolHandler } from './types.ts';

export const readLog: ToolHandler<ReadLogInput> = async ({ input, deps }) => {
  const found = await findRun({ id: input.id, readRuns: deps.readRuns });
  if ('error' in found) {
    return found.error;
  }
  const { id, status, logPath, repo } = found.record;
  const lines = await deps.readLog({
    logPath,
    count: input.lines ?? LOG_LINES.default,
    secrets: deps.readSecrets([repo]),
  });
  if (lines === null) {
    return errorResult(
      `The log of run ${id} is outside the sandwright logs folder, so it is not read.`,
    );
  }
  const structured = { id, status, lines, notice: UNTRUSTED_NOTICE };
  if (lines.length === 0) {
    return textResult({ parts: [`The log of run ${id} is empty, or was deleted.`], structured });
  }
  return textResult({
    parts: [
      `The last ${lines.length} lines of the log of run ${id}, ${status}.`,
      untrusted(lines.join('\n')),
    ],
    structured,
  });
};
