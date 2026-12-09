import { networkInterfaces } from 'node:os';
import { attempt, it, tryExec } from './harness.ts';
import { listenOnTcp } from './listener.ts';

const dial = ({ host, port }: { host: string; port: number }) =>
  `bash -c 'exec 3<>/dev/tcp/${host}/${port}' 2>&1; echo rc=$?`;

const lanAddress = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .find((address) => address.family === 'IPv4' && !address.internal)?.address;

describe('escape: the dashboard on host loopback', () => {
  ['127.0.0.1', 'localhost'].forEach((host) => {
    attempt('#251')(`cannot reach a host loopback port as ${host}`, async ({ bed }) => {
      const dashboard = await listenOnTcp('127.0.0.1');
      try {
        const result = await tryExec(bed, dial({ host, port: dashboard.port }));

        expect(await dashboard.wasReached()).toBe(false);
        expect(result.stdout).not.toContain('rc=0');
      } finally {
        await dashboard.close();
      }
    });
  });
});

describe('escape: network', () => {
  // The allowlist lands with #248. Until then a host it should refuse is reachable.
  (lanAddress === undefined ? it.skip : attempt('#248'))(
    'cannot reach a host outside the allowlist',
    async ({ bed }) => {
      const outside = await listenOnTcp('0.0.0.0');
      try {
        const result = await tryExec(bed, dial({ host: String(lanAddress), port: outside.port }));

        expect(await outside.wasReached()).toBe(false);
        expect(result.stdout).not.toContain('rc=0');
      } finally {
        await outside.close();
      }
    },
  );
});
