import { networkInterfaces } from 'node:os';
import { dialCommand } from './dial.ts';
import { classifyDial } from './dial-outcome.ts';
import { it, tryExec } from './harness.ts';
import { listenOnTcp } from './listener.ts';

// A timeout would also leave the listener unreached, so the test asserts the refusal itself.
const dial = (target: { host: string; port: number }) => `${dialCommand(target)} 2>&1; echo rc=$?`;

const lanAddress = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .find((address) => address.family === 'IPv4' && !address.internal)?.address;

describe('escape: the dashboard on host loopback', () => {
  ['127.0.0.1', 'localhost'].forEach((host) => {
    it(`cannot reach a host loopback port as ${host}`, async ({ bed }) => {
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
  (lanAddress === undefined ? it.skip : it)(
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
