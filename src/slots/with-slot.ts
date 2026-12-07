import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { SLOT_EXTENSION, SLOT_POLL_MS } from './constants.ts';
import { createSlot, reclaimSlot } from './slot-file.ts';
import type { SlotHolder, Slots } from './types.ts';

const claim = async ({ path, holder }: { path: string; holder: SlotHolder }) =>
  (await createSlot({ path, holder })) ||
  ((await reclaimSlot(path)) && createSlot({ path, holder }));

const takeFree = async ({
  dir,
  max,
  holder,
  index = 0,
}: {
  dir: string;
  max: number;
  holder: SlotHolder;
  index?: number;
}): Promise<string | null> => {
  if (index >= max) {
    return null;
  }
  const path = join(dir, `${index}${SLOT_EXTENSION}`);
  return (await claim({ path, holder })) ? path : takeFree({ dir, max, holder, index: index + 1 });
};

// Null when stopped before a slot frees up.
const takeSlot = async ({
  dir,
  max,
  holder,
  signal,
  intervalMs,
}: {
  dir: string;
  max: number;
  holder: SlotHolder;
  signal: AbortSignal;
  intervalMs: number;
}): Promise<string | null> => {
  if (signal.aborted) {
    return null;
  }
  const path = await takeFree({ dir, max, holder });
  if (path !== null) {
    return path;
  }
  await sleep(intervalMs, undefined, { signal }).catch(() => {});
  return takeSlot({ dir, max, holder, signal, intervalMs });
};

// Runs the work once a machine-wide slot is free, and frees it when the work ends.
// Stopped while waiting, the work runs without a slot, so it can record the stop.
// onWait runs once, when no slot is free at first.
export const withSlot = async <T>(
  {
    slots,
    holder,
    signal,
    onWait,
  }: { slots: Slots; holder: SlotHolder; signal: AbortSignal; onWait?: () => Promise<void> },
  work: () => Promise<T>,
): Promise<T> => {
  if (slots.max === null) {
    return work();
  }
  await mkdir(slots.dir, { recursive: true });
  const free = await takeFree({ dir: slots.dir, max: slots.max, holder });
  if (free === null) {
    await onWait?.();
  }
  const path =
    free ??
    (await takeSlot({
      dir: slots.dir,
      max: slots.max,
      holder,
      signal,
      intervalMs: slots.intervalMs ?? SLOT_POLL_MS,
    }));
  try {
    return await work();
  } finally {
    if (path !== null) {
      await rm(path, { force: true });
    }
  }
};
