import { join } from 'node:path';
import { it } from '#/test-support';
import { awaitPairing } from './await-pairing.ts';
import { openPairing, pairDevice } from './device-access.ts';
import { readPairing } from './device-store.ts';

const filesIn = (tempDir: string) => ({
  devicesFile: join(tempDir, 'devices.json'),
  pairingFile: join(tempDir, 'pairing.json'),
});

const MINUTE = 60 * 1000;

describe('awaitPairing', () => {
  it('ends with the name of the device that paired', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    const since = Date.now();
    const code = openPairing({ files, now: since });
    pairDevice({ files, code, name: 'iPhone', now: since });

    await expect(
      awaitPairing({ files, since, intervalMs: 5, signal: new AbortController().signal }),
    ).resolves.toEqual({ outcome: 'paired', name: 'iPhone' });
  });

  it('ends closed when wrong codes closed the window', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    const since = Date.now();
    const code = openPairing({ files, now: since });
    const wrong = code === '000000' ? '111111' : '000000';
    [1, 2, 3, 4, 5].forEach(() => pairDevice({ files, code: wrong, name: 'x', now: since }));

    await expect(
      awaitPairing({ files, since, intervalMs: 5, signal: new AbortController().signal }),
    ).resolves.toEqual({ outcome: 'closed' });
  });

  it('ends expired after 5 minutes, and closes the window', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    const since = Date.now() - 5 * MINUTE;
    openPairing({ files, now: since });

    await expect(
      awaitPairing({ files, since, intervalMs: 5, signal: new AbortController().signal }),
    ).resolves.toEqual({ outcome: 'expired' });
    expect(readPairing(files.pairingFile)).toBeNull();
  });

  it('closes the window when stopped', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    const since = Date.now();
    openPairing({ files, now: since });
    const stopping = new AbortController();

    const waiting = awaitPairing({ files, since, intervalMs: 5, signal: stopping.signal });
    stopping.abort();

    await expect(waiting).resolves.toEqual({ outcome: 'stopped' });
    expect(readPairing(files.pairingFile)).toBeNull();
  });
});
