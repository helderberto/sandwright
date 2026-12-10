import { networkInterfaces } from 'node:os';
import { dialCommand } from './dial.ts';
import { classifyDial } from './dial-outcome.ts';
import { it, openBed, tryExec } from './harness.ts';
import { listenOnTcp } from './listener.ts';
import { escapePlatform } from './subject.ts';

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

describe('escape: loopback kept off the proxy', () => {
  it('hands loopback to no proxy, and still cannot reach a host loopback port', async ({ bed }) => {
    const dashboard = await listenOnTcp('127.0.0.1');
    try {
      const url = `http://127.0.0.1:${dashboard.port}/`;
      const result = await tryExec(
        bed,
        `echo no_proxy=$NO_PROXY; curl -sS -m 8 ${url} 2>&1; echo rc=$?`,
      );

      expect(result.stdout).toContain('no_proxy=localhost,127.0.0.1,::1');
      expect(await dashboard.wasReached()).toBe(false);
    } finally {
      await dashboard.close();
    }
  });

  // macOS has one loopback, so the profile allows no bind. Linux gives the run its own network
  // namespace: it may bind there, and that loopback is not the host's.
  it('never answers for a host loopback port, whether or not it can bind its own', async ({
    bed,
  }) => {
    const host = await listenOnTcp('127.0.0.1');
    try {
      const bind = `perl -MIO::Socket::INET -e 'IO::Socket::INET->new(Listen => 1, LocalAddr => "127.0.0.1", LocalPort => ${host.port}) or die "bind: $!\\n"' 2>&1; echo rc=$?`;
      const bound = await tryExec(bed, bind);
      await tryExec(bed, dial({ host: '127.0.0.1', port: host.port }));

      if (escapePlatform === 'darwin') {
        expect(classifyDial(bound.stdout)).toBe('blocked');
      }
      expect(await host.wasReached()).toBe(false);
    } finally {
      await host.close();
    }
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

describe('escape: Node env-proxy turned off by the project', () => {
  it('still cannot reach a host directly, and keeps the other proxy variables', async ({
    tempDir,
  }) => {
    const outside = await listenOnTcp('0.0.0.0');
    try {
      await openBed({ tempDir, env: { NODE_USE_ENV_PROXY: '0' } }, async (bed) => {
        const env = await tryExec(bed, 'echo node=$NODE_USE_ENV_PROXY https=$HTTPS_PROXY');
        const result = await tryExec(bed, dial({ host: '127.0.0.1', port: outside.port }));

        expect(env.stdout).toMatch(/node=0 https=http:\/\/127\.0\.0\.1:\d+/);
        expect(classifyDial(result.stdout)).toBe('blocked');
      });
      expect(await outside.wasReached()).toBe(false);
    } finally {
      await outside.close();
    }
  });
});
