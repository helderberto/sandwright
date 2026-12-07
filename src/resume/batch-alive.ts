import { isSandwrightRun, type ProcessInfo } from '#/actions';
import type { BatchFile } from '#/batches';

// ps reads start times to the second, and a process starts before it saves its batch.
const START_SLACK_MS = 60 * 1000;

// After a restart the batch's pid may belong to another process: only its own run counts.
export const batchAlive = ({ batch, info }: { batch: BatchFile; info: ProcessInfo }) => {
  if (info.kind === 'gone') {
    return false;
  }
  if (info.kind === 'unverifiable') {
    return true;
  }
  return (
    isSandwrightRun(info.command) &&
    (info.startedAt === null ||
      info.startedAt.getTime() <= Date.parse(batch.startedAt) + START_SLACK_MS)
  );
};
