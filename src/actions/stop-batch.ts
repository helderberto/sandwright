import { RUN_ID_PATTERN } from '#/run-state';
import { LIVE_STATUSES } from './constants.ts';
import type { ActionDeps, ActionResult } from './types.ts';

// Ctrl-C for a batch run elsewhere: its process aborts every job and keeps their branches.
export const stopBatch = async (
  { batchId }: { batchId: string },
  deps: Pick<ActionDeps, 'readRecords' | 'isSandwrightProcess' | 'interrupt'>,
): Promise<ActionResult> => {
  if (!RUN_ID_PATTERN.test(batchId)) {
    return { ok: false, reason: `Invalid batch id "${batchId}": use the id sandwright runs lists` };
  }
  const live = (await deps.readRecords()).filter(
    (record) => record.batchId === batchId && LIVE_STATUSES.includes(record.status),
  );
  // Only a pid a live record of this batch names is ever signalled.
  const pids = [...new Set(live.map(({ pid }) => pid))];
  if (pids.length === 0) {
    return { ok: false, reason: `No live run in batch ${batchId}. Nothing to stop.` };
  }
  const checked = await Promise.all(
    pids.map(async (pid) => ({ pid, ok: await deps.isSandwrightProcess(pid) })),
  );
  const stranger = checked.find(({ ok }) => !ok);
  if (stranger !== undefined) {
    return {
      ok: false,
      reason: `Process ${stranger.pid} isn't a sandwright run any more. Nothing was signalled.`,
    };
  }
  pids.forEach((pid) => deps.interrupt(pid));
  return {
    ok: true,
    message: `Sent Ctrl-C to batch ${batchId} (pid ${pids.join(', ')}): its ${live.length} live runs stop, and keep their branches.`,
  };
};
