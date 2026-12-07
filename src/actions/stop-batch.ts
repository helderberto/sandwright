import { RUN_ID_PATTERN } from '#/run-state';
import type { RunRecord } from '#/shared';
import { LIVE_STATUSES } from './constants.ts';
import { isSandwrightRun } from './is-sandwright-run.ts';
import type { ActionDeps, ActionResult, ProcessInfo } from './types.ts';

// ps reads start times to the second, and a process starts before it queues its runs.
const START_SLACK_MS = 60 * 1000;

// Why a pid must not be signalled, or null when it's still the batch's own sandwright run.
const mismatch = ({
  batchId,
  pid,
  info,
  queuedAt,
}: {
  batchId: string;
  pid: number;
  info: ProcessInfo;
  queuedAt: number;
}): string | null => {
  if (info.kind === 'gone') {
    return `Process ${pid} has exited.`;
  }
  if (info.kind === 'found' && !isSandwrightRun(info.command)) {
    return `Process ${pid} isn't a sandwright run any more.`;
  }
  if (info.kind === 'unverifiable' || info.startedAt === null) {
    return `Couldn't verify that process ${pid} is batch ${batchId}'s sandwright run.`;
  }
  if (info.startedAt.getTime() > queuedAt + START_SLACK_MS) {
    return `Process ${pid} started after batch ${batchId} was queued, so it's another run now.`;
  }
  return null;
};

const firstQueued = ({ live, pid }: { live: readonly RunRecord[]; pid: number }) =>
  Math.min(
    ...live.filter((record) => record.pid === pid).map(({ queuedAt }) => Date.parse(queuedAt)),
  );

// Stops every live run of a batch through control requests, so each is saved as stopped.
export const stopBatch = async (
  { batchId }: { batchId: string },
  deps: Pick<ActionDeps, 'readRecords' | 'inspectProcess' | 'requestStop'>,
): Promise<ActionResult> => {
  if (!RUN_ID_PATTERN.test(batchId)) {
    return { ok: false, reason: `Invalid batch id "${batchId}": use the id sandwright runs lists` };
  }
  const live = (await deps.readRecords()).filter(
    (record) => record.batchId === batchId && LIVE_STATUSES.includes(record.status),
  );
  // Only a batch whose pid is still its own sandwright run gets requests.
  const pids = [...new Set(live.map(({ pid }) => pid))];
  if (pids.length === 0) {
    return { ok: false, reason: `No live run in batch ${batchId}. Nothing to stop.` };
  }
  const checked = await Promise.all(
    pids.map(async (pid) =>
      mismatch({
        batchId,
        pid,
        info: await deps.inspectProcess(pid),
        queuedAt: firstQueued({ live, pid }),
      }),
    ),
  );
  const refused = checked.find((reason) => reason !== null);
  if (refused !== undefined && refused !== null) {
    return { ok: false, reason: `${refused} Nothing was signalled.` };
  }
  await Promise.all(live.map(({ id }) => deps.requestStop(id)));
  return {
    ok: true,
    message: `Asked batch ${batchId}'s ${live.length} live runs to stop. They end as stopped within a few seconds, and keep their branches.`,
  };
};
