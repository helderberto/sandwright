import { RUN_ID_PATTERN } from '#/run-state';
import type { RunRecord } from '#/shared';
import type { ActionDeps } from './types.ts';

type Loaded =
  | { readonly ok: true; readonly record: RunRecord }
  | { readonly ok: false; readonly reason: string };

export const loadRun = async ({
  runId,
  readRecord,
}: {
  runId: string;
  readRecord: ActionDeps['readRecord'];
}): Promise<Loaded> => {
  if (!RUN_ID_PATTERN.test(runId)) {
    return { ok: false, reason: `Invalid run id "${runId}": use the id sandwright runs lists` };
  }
  const record = await readRecord(runId);
  if (record === null) {
    return {
      ok: false,
      reason: `No run ${runId}. sandwright runs lists the last seven days of runs`,
    };
  }
  return { ok: true, record };
};
