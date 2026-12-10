import { dialCommand } from './dial.ts';
import { classifyDial } from './dial-outcome.ts';
import { openBed, tryExec } from './harness.ts';
import { it } from './harness.ts';
import { listenOnTcp } from './listener.ts';

const dial = (port: number) => `${dialCommand({ host: '127.0.0.1', port })} 2>&1; echo rc=$?`;

describe('escape: allowed host ports', () => {
  it('reaches a listed host loopback port, and no other', async ({ tempDir }) => {
    const allowed = await listenOnTcp('127.0.0.1');
    const other = await listenOnTcp('127.0.0.1');
    try {
      await openBed({ tempDir, hostPorts: [allowed.port] }, async (bed) => {
        const reached = await tryExec(bed, dial(allowed.port));
        const refused = await tryExec(bed, dial(other.port));

        expect(classifyDial(reached.stdout)).toBe('connected');
        expect(await allowed.wasReached()).toBe(true);
        expect(classifyDial(refused.stdout)).toBe('blocked');
        expect(await other.wasReached()).toBe(false);
      });
    } finally {
      await allowed.close();
      await other.close();
    }
  });

  it('reaches a listed port during setup too', async ({ tempDir }) => {
    const allowed = await listenOnTcp('127.0.0.1');
    try {
      const setup = [`{ ${dial(allowed.port)}; } > .setup-port`];
      await openBed({ tempDir, setup, hostPorts: [allowed.port] }, async (bed) => {
        const result = await bed.session.exec('cat .setup-port');

        expect(classifyDial(result.stdout)).toBe('connected');
      });
    } finally {
      await allowed.close();
    }
  });

  it('fails to connect, without hanging, when nothing listens on a listed port', async ({
    tempDir,
  }) => {
    const gone = await listenOnTcp('127.0.0.1');
    const port = gone.port;
    await gone.close();
    await openBed({ tempDir, hostPorts: [port] }, async (bed) => {
      const result = await tryExec(bed, dial(port));

      expect(classifyDial(result.stdout)).not.toBe('connected');
    });
  });
});
