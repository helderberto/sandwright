import { setTimeout as sleep } from 'node:timers/promises';
import { closePairing } from './device-access.ts';
import { readDevices, readPairing } from './device-store.ts';
import { isOpen } from './pairing-window.ts';
import type { DeviceFiles } from './types.ts';

export type PairingEnd =
  | { readonly outcome: 'paired'; readonly name: string }
  | { readonly outcome: 'closed' | 'expired' | 'stopped' };

const pairedSince = ({ files, since }: { files: DeviceFiles; since: number }) =>
  readDevices(files.devicesFile).find(({ pairedAt }) => Date.parse(pairedAt) >= since);

// Waits while the window opened at `since` stays open. Any end but a pairing closes it.
export const awaitPairing = async ({
  files,
  since,
  intervalMs,
  signal,
}: {
  files: DeviceFiles;
  since: number;
  intervalMs: number;
  signal: AbortSignal;
}): Promise<PairingEnd> => {
  const window = readPairing(files.pairingFile);
  if (window === null) {
    const paired = pairedSince({ files, since });
    return paired === undefined ? { outcome: 'closed' } : { outcome: 'paired', name: paired.name };
  }
  if (signal.aborted || !isOpen({ window, now: Date.now() })) {
    closePairing(files);
    return { outcome: signal.aborted ? 'stopped' : 'expired' };
  }
  await sleep(intervalMs, undefined, { signal }).catch(() => undefined);
  return awaitPairing({ files, since, intervalMs, signal });
};
