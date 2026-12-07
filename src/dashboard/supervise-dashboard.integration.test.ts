import { readFile, writeFile } from 'node:fs/promises';
import { createServer, get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { it } from '#/test-support';
import { startDashboard } from './server.ts';
import { superviseDashboard } from './supervise-dashboard.ts';

const token = 'test-token-0123456789';

const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => resolve(port));
    });
  });

const healthWithToken = (port: number) =>
  new Promise<{ readonly status: number; readonly body: string }>((resolve, reject) => {
    const headers = { host: `localhost:${port}`, cookie: `sandwright_token=${token}` };
    get({ host: '127.0.0.1', port, path: '/api/health', headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      );
    }).on('error', reject);
  });

describe('superviseDashboard', () => {
  it('restarts on a changed install, on the same port and token', async ({ tempDir }) => {
    const packageJson = join(tempDir, 'package.json');
    await writeFile(packageJson, JSON.stringify({ version: '1.0.0' }));
    const readVersion = async () =>
      (JSON.parse(await readFile(packageJson, 'utf8')) as { version: string }).version;
    const port = await freePort();
    const stopping = new AbortController();
    const onRestart = vi.fn();
    const start = async () =>
      startDashboard({
        port,
        version: await readVersion(),
        runsDir: join(tempDir, 'runs'),
        logsDir: join(tempDir, 'logs'),
        controlDir: join(tempDir, 'control'),
        distDir: join(tempDir, 'dist'),
        lan: { token, hostnames: ['localhost'] },
      });
    const supervised = superviseDashboard({
      start,
      readStamp: readVersion,
      intervalMs: 10,
      signal: stopping.signal,
      onRestart,
    });
    onTestFinished(async () => {
      stopping.abort();
      await supervised;
    });
    await vi.waitFor(async () => {
      expect(JSON.parse((await healthWithToken(port)).body)).toMatchObject({ version: '1.0.0' });
    });

    await writeFile(packageJson, JSON.stringify({ version: '1.1.0' }));

    await vi.waitFor(async () => {
      const reply = await healthWithToken(port);
      expect(reply.status).toBe(200);
      expect(JSON.parse(reply.body)).toMatchObject({ version: '1.1.0' });
    });
    expect(onRestart).toHaveBeenCalledExactlyOnceWith('1.1.0');
  });

  it('closes the server when stopped', async ({ tempDir }) => {
    const port = await freePort();
    const stopping = new AbortController();
    const close = vi.fn(async () => undefined);
    const supervised = superviseDashboard({
      start: async () => ({ port, close }),
      readStamp: async () => join(tempDir, 'same'),
      intervalMs: 10,
      signal: stopping.signal,
    });

    stopping.abort();
    await supervised;

    expect(close).toHaveBeenCalledOnce();
  });
});
