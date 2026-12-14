import type { BatchFile } from '#/batches';
import type { ProjectState } from '#/projects';
import { READY_MIN_FREE_BYTES } from './constants.ts';
import type { ReadyCheck } from './types.ts';

const plural = ({ count, word }: { count: number; word: string }) =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

export const checkWatches = (states: readonly ProjectState[]): ReadyCheck => {
  const unwatched = states.filter((state) => state === 'not watching').length;
  if (states.length === 0) {
    return { name: 'watches', ok: true, reason: 'no projects listed' };
  }
  return unwatched === 0
    ? {
        name: 'watches',
        ok: true,
        reason: `${plural({ count: states.length, word: 'project' })} covered`,
      }
    : {
        name: 'watches',
        ok: false,
        reason: `${unwatched} of ${plural({ count: states.length, word: 'project' })} have no live watch`,
      };
};

const GB = 1024 ** 3;

export const checkDisk = (freeBytes: readonly number[]): ReadyCheck => {
  const low = freeBytes.filter((free) => free < READY_MIN_FREE_BYTES).length;
  const floor = `${READY_MIN_FREE_BYTES / GB} GB`;
  return low === 0
    ? { name: 'disk', ok: true, reason: `at least ${floor} free` }
    : {
        name: 'disk',
        ok: false,
        reason: `${plural({ count: low, word: 'folder' })} below ${floor} free`,
      };
};

export const checkStale = (count: number): ReadyCheck =>
  count === 0
    ? { name: 'stale', ok: true, reason: 'none' }
    : { name: 'stale', ok: false, reason: `${count} slots or batches whose process is gone` };

type OpenBatch = Pick<BatchFile, 'pid' | 'endedAt' | 'stopped' | 'resumedAt'>;

export const countStale = ({
  batches,
  slotPids,
  isAlive,
}: {
  batches: readonly OpenBatch[];
  slotPids: readonly number[];
  isAlive: (pid: number) => boolean;
}) =>
  batches.filter(
    (batch) =>
      batch.endedAt === null && !batch.stopped && batch.resumedAt === null && !isAlive(batch.pid),
  ).length + slotPids.filter((pid) => !isAlive(pid)).length;
