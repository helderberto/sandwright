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

// Ctrl-C for a batch run elsewhere: its process aborts every job and keeps their branches.
export const stopBatch = async (
  { batchId }: { batchId: string },
  deps: Pick<ActionDeps, 'readRecords' | 'inspectProcess' | 'interrupt'>,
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
  pids.forEach((pid) => deps.interrupt(pid));
  return {
    ok: true,
    message: `Sent Ctrl-C to batch ${batchId} (pid ${pids.join(', ')}): its ${live.length} live runs stop, and keep their branches.`,
  };
};
