import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest, type OutgoingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { readRunRecord, writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const send = ({
  port,
  path,
  headers,
}: {
  port: number;
  path: string;
  headers: OutgoingHttpHeaders;
}) =>
  new Promise<{ status: number; body: string }>((resolve, reject) => {
    const method = path === '/' ? 'GET' : 'POST';
    const given = Object.fromEntries(
      Object.entries(headers).filter(([, value]) => value !== undefined),
    );
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers: given }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      );
    });
    req.on('error', reject);
    req.end(method === 'POST' ? '{}' : undefined);
  });

const setup = async (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.distDir, { recursive: true });
  await writeFile(join(dirs.distDir, 'index.html'), '<html><head></head></html>');
  const dashboard = await startDashboard({ port: 0, version: '9.9.9', ...dirs });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  const host = `localhost:${port}`;
  const page = await send({ port, path: '/', headers: { host } });
  const csrf = /name="sandwright-csrf" content="([^"]+)"/.exec(page.body)?.[1] ?? '';
  const headers = {
    host,
    origin: `http://${host}`,
    'content-type': 'application/json',
    'x-sandwright-csrf': csrf,
  };
  const post = (path: string, overrides: OutgoingHttpHeaders = {}) =>
    send({ port, path, headers: { ...headers, ...overrides } });
  return { ...dirs, post };
};

const stale = runRecord({
  id: 'sandwright-stale',
  status: 'failed',
  pid: 999_999,
  finishedAt: '2026-12-05T09:00:00.000Z',
});

const live = runRecord({ id: 'sandwright-live', status: 'running', pid: process.pid });

describe('project actions through the write guard', () => {
  it('resolves a stale run with the token, through the resolve action', async ({ tempDir }) => {
    const { runsDir, post } = await setup(tempDir);
    await writeRunRecord({ dir: runsDir, record: stale });

    const reply = await post('/api/runs/sandwright-stale/resolve');

    expect(reply.status).toBe(200);
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-stale' })).toMatchObject({
      resolvedAt: expect.any(String),
    });
  });

  it('stops a batch through the stop batch action', async ({ tempDir }) => {
    const { runsDir, post } = await setup(tempDir);
    await writeRunRecord({ dir: runsDir, record: live });

    const reply = await post(`/api/batches/${live.batchId}/stop`);

    expect(reply.status).toBe(409);
    expect(JSON.parse(reply.body)).toMatchObject({
      ok: false,
      reason: expect.stringContaining('Nothing was signalled.'),
    });
  });

  it.for([
    { 'x-sandwright-csrf': undefined },
    { 'x-sandwright-csrf': 'wrong' },
    { origin: 'http://evil.example' },
  ])(
    'refuses resolve stale and stop batch without permission: %o',
    async (overrides, { tempDir }) => {
      const { runsDir, controlDir, post } = await setup(tempDir);
      await writeRunRecord({ dir: runsDir, record: stale });
      await writeRunRecord({ dir: runsDir, record: live });

      expect((await post('/api/runs/sandwright-stale/resolve', overrides)).status).toBe(403);
      expect((await post(`/api/batches/${live.batchId}/stop`, overrides)).status).toBe(403);
      expect(await readRunRecord({ dir: runsDir, id: 'sandwright-stale' })).toMatchObject({
        resolvedAt: null,
      });
      expect(existsSync(controlDir)).toBe(false);
    },
  );
});
