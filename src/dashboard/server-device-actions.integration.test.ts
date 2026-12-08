import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { join } from 'node:path';
import { openPairing, pairDevice, revokeDevice } from '#/devices';
import { readRunRecord, writeRunRecord } from '#/run-state';
import type { RunRecord } from '#/shared';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

interface Reply {
  readonly status: number;
  readonly text: string;
}

const send = ({
  port,
  path,
  headers,
  body = null,
}: {
  port: number;
  path: string;
  headers: Readonly<Record<string, string>>;
  body?: string | null;
}) =>
  new Promise<Reply>((resolve, reject) => {
    const method = body === null ? 'GET' : 'POST';
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString('utf8') });
      });
    });
    req.on('error', reject);
    req.end(body ?? undefined);
  });

const CSRF = /name="sandwright-csrf" content="([^"]+)"/;

const setup = async (tempDir: string) => {
  const files = {
    devicesFile: join(tempDir, 'state', 'devices.json'),
    pairingFile: join(tempDir, 'state', 'pairing.json'),
  };
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.distDir, { recursive: true });
  await writeFile(join(dirs.distDir, 'index.html'), '<html><head></head></html>');
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    ...dirs,
    lan: { hostnames: ['localhost', '127.0.0.1', 'my-mac.local'], devices: files },
  });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  const host = `my-mac.local:${port}`;
  const code = openPairing({ files, now: Date.now() });
  const { token } = pairDevice({ files, code, name: 'iPhone', now: Date.now() });
  const cookie = `sandwright_session=${token ?? ''}`;
  const page = await send({ port, path: '/', headers: { host, cookie } });
  const headers = {
    host,
    cookie,
    origin: `http://${host}`,
    'content-type': 'application/json',
    'x-sandwright-csrf': CSRF.exec(page.text)?.[1] ?? '',
  };
  const post = (path: string, { body = '{}', extra = {} } = {}) =>
    send({ port, path, headers: { ...headers, ...extra }, body });
  const runs = async () =>
    (
      JSON.parse((await send({ port, path: '/api/runs', headers: { host, cookie } })).text) as {
        runs: readonly (RunRecord & {
          allowedActions: readonly string[];
          deviceActions: readonly unknown[];
        })[];
      }
    ).runs;
  const save = (record: RunRecord) => writeRunRecord({ dir: dirs.runsDir, record });
  return { ...dirs, files, port, host, page, post, runs, save };
};

const id = runRecord().id;

describe('paired device actions', () => {
  describe('Rendering', () => {
    it("puts the device's own write token in its page, and none in a page without a session", async ({
      tempDir,
    }) => {
      const { port, host, page } = await setup(tempDir);

      const anonymous = await send({ port, path: '/', headers: { host } });

      expect(CSRF.exec(page.text)?.[1]).toMatch(/^[\w-]{20,}$/);
      expect(anonymous.text).not.toMatch(CSRF);
    });

    it('offers a device only the actions it may take', async ({ tempDir }) => {
      const { runs, save } = await setup(tempDir);
      await save(runRecord({ status: 'failed', pid: 999_999 }));

      const [run] = await runs();

      expect(run?.allowedActions).not.toContain('discard');
      expect(run?.allowedActions).toEqual(expect.arrayContaining(['retry', 'resolve']));
    });
  });

  describe('User Interactions', () => {
    it('resolves a run and records the device on it', async ({ tempDir }) => {
      const { runsDir, post, runs, save } = await setup(tempDir);
      await save(runRecord({ status: 'failed', pid: 999_999 }));

      const reply = await post(`/api/runs/${id}/resolve`, { body: '{"reason":null}' });

      expect(reply.status).toBe(200);
      expect(await readRunRecord({ dir: runsDir, id })).toMatchObject({
        resolvedAt: expect.any(String),
      });
      expect((await runs())[0]?.deviceActions).toEqual([
        { runId: id, action: 'resolve', device: 'iPhone', at: expect.any(String) },
      ]);
    });

    it('stops a running run', async ({ tempDir }) => {
      const { controlDir, post, save } = await setup(tempDir);
      await save(runRecord({ status: 'running', pid: process.pid }));

      expect((await post(`/api/runs/${id}/stop`)).status).toBe(200);
      expect(existsSync(join(controlDir, `${id}.json`))).toBe(true);
    });

    it.for([
      { action: 'continue', status: 'done', reason: 'is done' },
      { action: 'retry', status: 'running', reason: 'still running' },
    ] as const)(
      'takes $action through the action layer, which answers with its refusal',
      async ({ action, status, reason }, { tempDir }) => {
        const { post, runs, save } = await setup(tempDir);
        await save(runRecord({ status, pid: process.pid }));

        const reply = await post(`/api/runs/${id}/${action}`);

        expect(reply.status).toBe(409);
        expect(reply.text).toContain(reason);
        expect((await runs())[0]?.deviceActions).toEqual([]);
      },
    );
  });

  describe('Edge Cases', () => {
    it.for([
      `/api/runs/${id}/discard`,
      `/api/runs/${id}/unresolve`,
      `/api/runs/${id}/approve`,
      `/api/batches/${runRecord().batchId}/stop`,
    ])('refuses %s from a device', async (path, { tempDir }) => {
      const { runsDir, post, save } = await setup(tempDir);
      await save(runRecord({ status: 'stopped', pid: 999_999 }));

      expect((await post(path, { body: '{"confirm":true}' })).status).toBe(403);
      expect(await readRunRecord({ dir: runsDir, id })).not.toBeNull();
    });

    it('refuses a write without the CSRF header', async ({ tempDir }) => {
      const { runsDir, post, save } = await setup(tempDir);
      await save(runRecord({ status: 'failed', pid: 999_999 }));

      const reply = await post(`/api/runs/${id}/resolve`, { extra: { 'x-sandwright-csrf': '' } });

      expect(reply.status).toBe(403);
      expect(await readRunRecord({ dir: runsDir, id })).toMatchObject({ resolvedAt: null });
    });

    it('refuses a session that came through remote access', async ({ tempDir }) => {
      const { files, post, save } = await setup(tempDir);
      await save(runRecord({ status: 'failed', pid: 999_999 }));
      const stored = JSON.parse(readFileSync(files.devicesFile, 'utf8')) as {
        devices: readonly object[];
      };
      writeFileSync(
        files.devicesFile,
        JSON.stringify({ devices: stored.devices.map((device) => ({ ...device, via: 'remote' })) }),
      );

      expect((await post(`/api/runs/${id}/resolve`)).status).toBe(403);
    });

    it("refuses a revoked device's next write", async ({ tempDir }) => {
      const { files, runsDir, post, save } = await setup(tempDir);
      await save(runRecord({ status: 'failed', pid: 999_999 }));

      revokeDevice({ files, ref: 'iPhone' });
      const reply = await post(`/api/runs/${id}/resolve`);

      expect(reply.status).toBe(401);
      expect(await readRunRecord({ dir: runsDir, id })).toMatchObject({ resolvedAt: null });
    });
  });
});
