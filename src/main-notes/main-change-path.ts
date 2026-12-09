import { join } from 'node:path';
import { RUN_ID_PATTERN } from '#/run-state';

export const mainChangePath = ({ dir, runId }: { dir: string; runId: string }) => {
  if (!RUN_ID_PATTERN.test(runId)) {
    throw new Error(`Invalid run id: ${runId}`);
  }
  return join(dir, `${runId}.main-changes.jsonl`);
};
