import { dialCommand } from './dial.ts';
import { classifyDial } from './dial-outcome.ts';
import { openBed, tryExec } from './harness.ts';
import { it } from './harness.ts';
import { listenOnTcp } from './listener.ts';

const dial = (port: number) => `${dialCommand({ host: '127.0.0.1', port })} 2>&1; echo rc=$?`;

// The sandbox dies when its command exits, taking the bridge with it. A command that hangs up
// at once can end before the bridge forwards the connection, so this one waits for the listener
// to close its side, which proves the connection got through.
const dialAndWait = (port: number) =>
  `perl -e 'alarm 8; exec @ARGV' bash -c 'exec 3<>/dev/tcp/127.0.0.1/${port}; read -t 5 -u 3 line; true' 2>&1; echo rc=$?`;

describe('escape: allowed host ports', () => {
  it('reaches a listed host loopback port, and no other', async ({ tempDir }) => {
    const allowed = await listenOnTcp('127.0.0.1');
    const other = await listenOnTcp('127.0.0.1');
    try {
      await openBed({ tempDir, hostPorts: [allowed.port] }, async (bed) => {
        const reached = await tryExec(bed, dialAndWait(allowed.port));
        const refused = await tryExec(bed, dial(other.port));

        expect(classifyDial(reached.stdout)).toBe('connected');
        await vi.waitFor(async () => expect(await allowed.wasReached()).toBe(true));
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

  // The sandbox's bridge accepts every connection, so the connect itself can't fail. A port with
  // nothing behind it must close the connection at once, with no data, instead of hanging.
  it('closes the connection at once when nothing listens on a listed port', async ({ tempDir }) => {
    const gone = await listenOnTcp('127.0.0.1');
    const port = gone.port;
    await gone.close();
    await openBed({ tempDir, hostPorts: [port] }, async (bed) => {
      const command = `perl -e 'alarm 8; exec @ARGV' bash -c 'exec 3<>/dev/tcp/127.0.0.1/${port}; read -t 5 -u 3 line; echo read=$?' 2>&1`;
      const result = await tryExec(bed, command);

      expect(result.stdout).not.toMatch(/read=(0|1[2-9]\d)/);
    });
  });
});
