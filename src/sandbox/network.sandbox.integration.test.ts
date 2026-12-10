import { lookup } from 'node:dns/promises';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { it } from './temp-dir.ts';
import { openBox } from './open-box.ts';
import type { Box, Network, RunSpec } from './types.ts';

const NODE_DIR = dirname(process.execPath);

const specFor = ({
  worktree,
  network,
  script,
}: {
  worktree: string;
  network: Network;
  script: string;
}): RunSpec => ({
  worktree,
  env: {},
  network,
  limits: {},
  argv: ['sh', '-c', script],
  readOnly: [NODE_DIR],
  writable: [],
  protectedPaths: [],
  pathDirs: [NODE_DIR],
});

const listen = () =>
  new Promise<{ port: number; reached: () => boolean; close: () => void }>((resolve) => {
    const state = new Map<'reached', boolean>();
    const server = createServer((socket) => {
      state.set('reached', true);
      socket.destroy();
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        port: typeof address === 'object' && address !== null ? address.port : 0,
        reached: () => state.get('reached') === true,
        close: () => server.close(),
      });
    });
  });

const online = await lookup('example.com').then(
  () => true,
  () => false,
);

// Bubblewrap on Linux, Seatbelt on macOS; CI runs these on both.
describe.runIf(['linux', 'darwin'].includes(process.platform))('a locked box', () => {
  const closing = new Set<Box>();
  afterEach(() => {
    closing.forEach((box) => box.close());
    closing.clear();
  });
  const open = async (tempDir: string) => {
    const worktree = join(tempDir, 'work');
    await mkdir(worktree);
    const box = await openBox();
    closing.add(box);
    return { box, worktree };
  };
  const ENFORCE: Network = { mode: 'enforce', allow: ['example.com'] };

  it('never reaches a host loopback port, in observe mode either', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    const origin = await listen();
    const dial = `bash -c 'exec 3<>/dev/tcp/127.0.0.1/${origin.port}'; echo rc=$?`;
    try {
      const observed = await box.run(
        specFor({ worktree, network: { mode: 'observe', allow: [] }, script: dial }),
      );
      const locked = await box.run(specFor({ worktree, network: ENFORCE, script: dial }));

      expect(observed.stdout).not.toContain('rc=0');
      expect(locked.stdout).not.toContain('rc=0');
      expect(origin.reached()).toBe(false);
    } finally {
      origin.close();
    }
  });

  it('reaches the proxy port while locked, and no other port on the loopback', async ({
    tempDir,
  }) => {
    const { box, worktree } = await open(tempDir);
    const dashboard = await listen();
    try {
      const dial = (port: string) => `bash -c 'exec 3<>/dev/tcp/127.0.0.1/${port}'; echo rc=$?`;
      const proxy = await box.run(
        specFor({ worktree, network: ENFORCE, script: dial('${HTTPS_PROXY##*:}') }),
      );
      const other = await box.run(
        specFor({ worktree, network: ENFORCE, script: dial(String(dashboard.port)) }),
      );

      expect(proxy.stdout).toContain('rc=0');
      expect(other.stdout).not.toContain('rc=0');
      expect(dashboard.reached()).toBe(false);
    } finally {
      dashboard.close();
    }
  });

  it.runIf(process.platform === 'linux')(
    "shows a command only its own proxy socket, not the other policies'",
    async ({ tempDir }) => {
      const { box, worktree } = await open(tempDir);
      const net = join(dirname(box.tmp), 'net');
      const other: Network = { mode: 'enforce', allow: ['other.example'] };
      await box.run(specFor({ worktree, network: other, script: 'true' }));

      const result = await box.run(
        specFor({ worktree, network: ENFORCE, script: `ls '${net}'; echo done` }),
      );

      expect(result.stdout.split('\n').filter((line) => line.endsWith('.sock'))).toHaveLength(1);
    },
  );

  it('fails a host off the list at once, and reports it as a suggestion', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    const started = Date.now();

    const result = await box.run(
      specFor({
        worktree,
        network: ENFORCE,
        script: 'curl -sS -m 10 -o /dev/null https://evil.example/ 2>&1; echo rc=$?',
      }),
    );

    expect(Date.now() - started).toBeLessThan(5000);
    expect(result.stdout).toMatch(/403/);
    expect(result.stdout).not.toContain('rc=0');
    expect(box.network().blocked).toEqual(['evil.example']);
  });

  it('fails a client that skips the proxy at once, since there is no route', async ({
    tempDir,
  }) => {
    const { box, worktree } = await open(tempDir);
    const started = Date.now();

    const result = await box.run(
      specFor({
        worktree,
        network: ENFORCE,
        script: "curl --noproxy '*' -sS -m 10 -o /dev/null http://203.0.113.5/ 2>&1; echo rc=$?",
      }),
    );

    expect(Date.now() - started).toBeLessThan(5000);
    expect(result.stdout).not.toContain('rc=0');
  });

  it('cannot reach a host loopback port through the proxy either', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    const dashboard = await listen();
    try {
      const result = await box.run(
        specFor({
          worktree,
          network: { mode: 'observe', allow: [] },
          script: `curl -sS --noproxy '' -m 5 -o /dev/null -w '%{http_code}' http://127.0.0.1:${dashboard.port}/ 2>&1`,
        }),
      );

      expect(result.stdout).toBe('403');
      expect(dashboard.reached()).toBe(false);
    } finally {
      dashboard.close();
    }
  });

  it.runIf(online)('cannot resolve a name itself, so DNS is no way out', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);
    const lookup =
      "node -e \"require('dns').lookup('example.com', (e) => process.exit(e ? 1 : 0))\"";

    const result = await box.run(
      specFor({ worktree, network: ENFORCE, script: `${lookup}; echo rc=$?` }),
    );

    expect(result.stdout).not.toContain('rc=0');
  });

  it.runIf(online)('reaches an allowed host through the proxy', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(
      specFor({
        worktree,
        network: ENFORCE,
        script: "curl -sS -m 15 -o /dev/null -w '%{http_code}' https://example.com/",
      }),
    );

    expect(result.stdout).toBe('200');
    expect(box.network().reached).toEqual(['example.com']);
  });

  it.runIf(online)('observe mode reaches any host and records it', async ({ tempDir }) => {
    const { box, worktree } = await open(tempDir);

    const result = await box.run(
      specFor({
        worktree,
        network: { mode: 'observe', allow: [] },
        script: "curl -sS -m 15 -o /dev/null -w '%{http_code}' https://example.com/",
      }),
    );

    expect(result.stdout).toBe('200');
    expect(box.network()).toEqual({ reached: ['example.com'], blocked: [] });
  });
});
