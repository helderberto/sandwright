import { createServer } from 'node:net';
import { openBox } from './open-box.ts';
import type { Box } from './types.ts';
import { hostExec } from './vm-host-exec.ts';
import { removeVmTempDir, vmAvailable, vmSpec, vmTempDir } from './vm-bed.ts';

const available = await vmAvailable();

// A TCP server on the box's own loopback, and a client in the same box that talks to it.
const LOOPBACK_SERVER = `
const net = require('node:net');
const server = net.createServer((c) => c.end('pong')).listen(0, '127.0.0.1', () => {
  net.connect(server.address().port, '127.0.0.1').on('data', (d) => {
    console.log(String(d));
    server.close();
  });
});
`;

const DIAL = (port: number) => `
require('node:net').connect(${port}, '127.0.0.1')
  .on('connect', () => { console.log('connected'); process.exit(0); })
  .on('error', (e) => { console.log(e.code); process.exit(1); });
`;

describe.runIf(available)('the VM box', () => {
  const opened: { box?: Box; dir?: string } = {};

  beforeEach(async () => {
    opened.box = await openBox({ vm: true });
    opened.dir = await vmTempDir();
  });

  afterEach(async () => {
    opened.box?.close();
    if (opened.dir !== undefined) {
      await removeVmTempDir(opened.dir);
    }
  });

  const run = (argv: readonly string[], rest = {}) => {
    const { box, dir } = opened;
    if (box === undefined || dir === undefined) {
      throw new Error('box not open');
    }
    return box.run(vmSpec({ worktree: dir, argv, ...rest }));
  };

  it('runs a command as a Linux jail would, in the worktree', async () => {
    const result = await run(['sh', '-c', 'uname -s && pwd']);
    expect(result.exitCode).toBe(0);
    expect(result.stdout.split('\n')).toEqual(['Linux', opened.dir, '']);
  });

  it('passes the exit code and stdin through', async () => {
    const result = await run(['sh', '-c', 'cat; exit 7'], { stdin: 'hello' });
    expect(result).toMatchObject({ exitCode: 7, stdout: 'hello' });
  });

  it('starts a TCP server on its own loopback and connects to it', async () => {
    const result = await run(['node', '-e', LOOPBACK_SERVER]);
    expect(result.stderr).toBe('');
    expect(result.stdout.trim()).toBe('pong');
  });

  it("cannot reach a server on the Mac's loopback", async () => {
    const connections: string[] = [];
    const server = createServer((socket) => {
      connections.push('seen');
      socket.end();
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address !== null ? address.port : 0;
    try {
      const result = await run(['node', '-e', DIAL(port)]);
      expect(result.stdout.trim()).toBe('ECONNREFUSED');
      expect(connections).toEqual([]);
    } finally {
      server.close();
    }
  });

  it('writes its worktree through to the Mac', async () => {
    await run(['sh', '-c', 'echo made-in-vm > file.txt']);
    const { readFile } = await import('node:fs/promises');
    expect(await readFile(`${opened.dir}/file.txt`, 'utf8')).toBe('made-in-vm\n');
  });

  it('does not run on after the host kills the run', async () => {
    const controller = new AbortController();
    const { box, dir } = opened;
    const running = box?.run(vmSpec({ worktree: dir ?? '', argv: ['sleep', '60'] }), {
      signal: controller.signal,
    });
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    controller.abort();
    await running;
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    const left = await hostExec({
      bin: 'limactl',
      args: ['shell', 'sandwright', '--', 'sh', '-c', 'pgrep -f "sleep 6[0]"'],
    });
    expect(left.ok).toBe(false);
  });
});
