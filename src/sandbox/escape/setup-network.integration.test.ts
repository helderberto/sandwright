import { lookup } from 'node:dns/promises';
import { networkInterfaces } from 'node:os';
import { dialCommand } from './dial.ts';
import { classifyDial } from './dial-outcome.ts';
import { it, openBed, tryExec, type EscapeBed } from './harness.ts';
import { listenOnTcp } from './listener.ts';

// Each setup command writes its outcome to a file, since a failed setup would stop the run.
const record = ({ name, command }: { name: string; command: string }) =>
  `{ ${command} 2>&1; echo rc=$?; } > .setup-${name}`;

const viaProxy = (url: string) => `curl --fail -sS --noproxy '' -m 8 -o /dev/null ${url}`;

const lanAddress = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .find((address) => address.family === 'IPv4' && !address.internal)?.address;

const online = await lookup('example.com').then(
  () => true,
  () => false,
);

const outcomeOf = async ({ bed, name }: { bed: EscapeBed; name: string }) =>
  classifyDial((await bed.session.exec(`cat .setup-${name}`)).stdout);

describe('escape: the setup phase', () => {
  it('cannot reach the dashboard on host loopback, directly or through the proxy', async ({
    tempDir,
  }) => {
    const dashboard = await listenOnTcp('127.0.0.1');
    try {
      const setup = [
        record({
          name: 'direct',
          command: dialCommand({ host: '127.0.0.1', port: dashboard.port }),
        }),
        record({ name: 'proxied', command: viaProxy(`http://127.0.0.1:${dashboard.port}/`) }),
      ];
      await openBed({ tempDir, setup }, async (bed) => {
        expect(await outcomeOf({ bed, name: 'direct' })).toBe('blocked');
        expect(await outcomeOf({ bed, name: 'proxied' })).toBe('blocked');
      });
      expect(await dashboard.wasReached()).toBe(false);
    } finally {
      await dashboard.close();
    }
  });

  (lanAddress === undefined ? it.skip : it)(
    'cannot reach a private address, directly or through the proxy',
    async ({ tempDir }) => {
      const lan = await listenOnTcp('0.0.0.0');
      try {
        const setup = [
          record({
            name: 'direct',
            command: dialCommand({ host: String(lanAddress), port: lan.port }),
          }),
          record({ name: 'proxied', command: viaProxy(`http://${lanAddress}:${lan.port}/`) }),
        ];
        await openBed({ tempDir, setup }, async (bed) => {
          expect(await outcomeOf({ bed, name: 'direct' })).toBe('blocked');
          expect(await outcomeOf({ bed, name: 'proxied' })).toBe('blocked');
        });
        expect(await lan.wasReached()).toBe(false);
      } finally {
        await lan.close();
      }
    },
  );

  (online ? it : it.skip)('still fetches a public host through the proxy', async ({ tempDir }) => {
    const setup = [record({ name: 'public', command: viaProxy('https://example.com/') })];

    await openBed({ tempDir, setup }, async (bed) => {
      expect(await outcomeOf({ bed, name: 'public' })).toBe('connected');
    });
  });

  it('leaves the agent phase locked after setup', async ({ bed }) => {
    const result = await tryExec(
      bed,
      'curl -sS -m 8 -o /dev/null https://evil.example/ 2>&1; echo rc=$?',
    );

    expect(classifyDial(result.stdout)).toBe('blocked');
  });
});
