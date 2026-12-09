import { setTimeout as sleep } from 'node:timers/promises';
import { LOAD_POLL_MS } from './constants.ts';
import type { LoadGate } from './types.ts';

// Resolves once the load is at or below the cap, or when stopped while it waits.
// onWait runs once, with why, when the load is above the cap at first.
export const waitForLoad = async ({
  gate,
  signal,
  onWait,
  told = false,
}: {
  gate: LoadGate;
  signal: AbortSignal;
  onWait?: (why: string) => Promise<void>;
  told?: boolean;
}): Promise<void> => {
  const load = gate.read();
  if (load <= gate.maxLoad || signal.aborted) {
    return;
  }
  if (!told) {
    await onWait?.(`Waiting for the load to drop: ${load.toFixed(1)}, above ${gate.maxLoad}`);
  }
  await sleep(gate.intervalMs ?? LOAD_POLL_MS, undefined, { signal }).catch(() => {});
  return waitForLoad({ gate, signal, onWait, told: true });
};
