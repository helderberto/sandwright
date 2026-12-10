import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { SLOT_EXTENSION, SLOT_POLL_MS } from './constants.ts';
import { createSlot, reclaimSlot } from './slot-file.ts';
import type { SlotHolder, Slots } from './types.ts';

interface Taken {
  readonly path: string;
  readonly index: number;
}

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
}): Promise<Taken | null> => {
  if (index >= max) {
    return null;
  }
  const path = join(dir, `${index}${SLOT_EXTENSION}`);
  return (await claim({ path, holder }))
    ? { path, index }
    : takeFree({ dir, max, holder, index: index + 1 });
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
}): Promise<Taken | null> => {
  if (signal.aborted) {
    return null;
  }
  const taken = await takeFree({ dir, max, holder });
  if (taken !== null) {
    return taken;
  }
  await sleep(intervalMs, undefined, { signal }).catch(() => {});
  return takeSlot({ dir, max, holder, signal, intervalMs });
};

// Runs the work once a machine-wide slot is free, and frees it when the work ends.
// The work gets its slot's index, the lowest free one. With no cap, a slot is always free.
// Stopped while waiting, the work runs without a slot, so it can record the stop. Its slot is null.
// onWait runs once, when no slot is free at first.
export const withSlot = async <T>(
  {
    slots,
    holder,
    signal,
    onWait,
  }: { slots: Slots; holder: SlotHolder; signal: AbortSignal; onWait?: () => Promise<void> },
  work: (slot: number | null) => Promise<T>,
): Promise<T> => {
  const max = slots.max ?? Infinity;
  await mkdir(slots.dir, { recursive: true });
  const free = await takeFree({ dir: slots.dir, max, holder });
  if (free === null) {
    await onWait?.();
  }
  const taken =
    free ??
    (await takeSlot({
      dir: slots.dir,
      max,
      holder,
      signal,
      intervalMs: slots.intervalMs ?? SLOT_POLL_MS,
    }));
  try {
    return await work(taken?.index ?? null);
  } finally {
    if (taken !== null) {
      await rm(taken.path, { force: true });
    }
  }
};
