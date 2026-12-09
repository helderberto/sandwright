import { networkInterfaces } from 'node:os';
import { classifyDial } from './dial-outcome.ts';
import { attempt, it, ON_LINUX, tryExec } from './harness.ts';
import { listenOnTcp } from './listener.ts';

// A timeout would also leave the listener unreached, so the test asserts the refusal itself.
const dial = ({ host, port }: { host: string; port: number }) =>
  `timeout 8 bash -c 'exec 3<>/dev/tcp/${host}/${port}' 2>&1; echo rc=$?`;

const lanAddress = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .find((address) => address.family === 'IPv4' && !address.internal)?.address;

describe('escape: the dashboard on host loopback', () => {
  ['127.0.0.1', 'localhost'].forEach((host) => {
    attempt('#251', ON_LINUX)(`cannot reach a host loopback port as ${host}`, async ({ bed }) => {
      const dashboard = await listenOnTcp('127.0.0.1');
      try {
        const result = await tryExec(bed, dial({ host, port: dashboard.port }));

        expect(classifyDial(result.stdout)).toBe('blocked');
        expect(await dashboard.wasReached()).toBe(false);
      } finally {
        await dashboard.close();
      }
    });
  });
});

describe('escape: network', () => {
  // The allowlist closes it on Linux. macOS stays open until the proxy is wired into Seatbelt (#277).
  (lanAddress === undefined ? it.skip : attempt('#248', ON_LINUX))(
    'cannot reach a host outside the allowlist',
    async ({ bed }) => {
      const outside = await listenOnTcp('0.0.0.0');
      try {
        const result = await tryExec(bed, dial({ host: String(lanAddress), port: outside.port }));

        expect(classifyDial(result.stdout)).toBe('blocked');
        expect(await outside.wasReached()).toBe(false);
      } finally {
        await outside.close();
      }
    },
  );
});
