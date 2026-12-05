import { RUN_STATUS } from '#/shared';
import { LIVE_STATUSES } from './constants.ts';
import { loadRun } from './load-run.ts';
import type { ActionDeps, ActionResult } from './types.ts';

// Stops one job of a batch through a control request; the batch's other jobs go on.
export const stopRun = async (
  { runId }: { runId: string },
  deps: Pick<ActionDeps, 'readRecord' | 'requestStop'>,
): Promise<ActionResult> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  if (record.status === RUN_STATUS.interrupted) {
    return {
      ok: false,
      reason: `${runId} isn't running: its sandwright run process is gone. Nothing to stop.`,
    };
  }
  if (!LIVE_STATUSES.includes(record.status)) {
    return { ok: false, reason: `${runId} already ended: ${record.status}. Nothing to stop.` };
  }
  await deps.requestStop(runId);
  if (record.status === RUN_STATUS.queued) {
    return {
      ok: true,
      message: `Asked ${runId} to stop. It hasn't started, so it's skipped when its turn comes.`,
    };
  }
  return {
    ok: true,
    message: `Asked ${runId} to stop. It ends as stopped within a few seconds, and keeps its branch ${record.branch}.`,
  };
};
