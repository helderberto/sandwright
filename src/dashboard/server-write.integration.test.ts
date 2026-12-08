import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest, type OutgoingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { readRunRecord, writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

interface Reply {
  readonly status: number;
  readonly body: string;
}

const send = ({
  port,
  method,
  path,
  headers,
  body = '',
}: {
  port: number;
  method: string;
  path: string;
  headers: OutgoingHttpHeaders;
  body?: string;
}) =>
  new Promise<Reply>((resolve, reject) => {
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
    req.end(body);
  });

const setup = async ({ tempDir, lan = false }: { tempDir: string; lan?: boolean }) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.distDir, { recursive: true });
  await writeFile(join(dirs.distDir, 'index.html'), '<html><head><title>x</title></head></html>');
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    ...dirs,
    lan: lan
      ? {
          hostnames: ['localhost', '127.0.0.1', 'my-mac.local'],
          devices: {
            devicesFile: join(tempDir, 'devices.json'),
            pairingFile: join(tempDir, 'pairing.json'),
          },
        }
      : null,
  });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  // Another device reaches the dashboard by the machine's LAN name.
  const host = lan ? `my-mac.local:${port}` : `localhost:${port}`;
  const page = await send({ port, method: 'GET', path: '/', headers: { host } });
  const csrf = /name="sandwright-csrf" content="([^"]+)"/.exec(page.body)?.[1] ?? '';
  const headers = {
    host,
    origin: `http://${host}`,
    'content-type': 'application/json',
    'x-sandwright-csrf': csrf,
  };
  const post = ({
    path,
    body = '{}',
    ...overrides
  }: { path: string; body?: string } & OutgoingHttpHeaders) =>
    send({ port, method: 'POST', path, body, headers: { ...headers, ...overrides } });
  return { ...dirs, port, page, csrf, post };
};

const failed = (runsDir: string) =>
  writeRunRecord({
    dir: runsDir,
    record: runRecord({ id: 'sandwright-a', status: 'failed', pid: 999_999 }),
  });

describe('dashboard write routes', () => {
  it('puts a per-start token in the page, and a new one on each start', async ({ tempDir }) => {
    const first = await setup({ tempDir });
    const second = await setup({ tempDir });

    expect(first.csrf).toMatch(/^[\w-]{32}$/);
    expect(second.csrf).not.toBe(first.csrf);
    expect(first.page.body).toContain('<title>x</title>');
  });

  it('resolves a run, with its reason', async ({ tempDir }) => {
    const { runsDir, post } = await setup({ tempDir });
    await failed(runsDir);

    const reply = await post({
      path: '/api/runs/sandwright-a/resolve',
      body: '{"reason":"fixed in 0.10.1"}',
    });

    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.body)).toMatchObject({ ok: true });
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-a' })).toMatchObject({
      resolvedReason: 'fixed in 0.10.1',
    });
  });

  it('unresolves a run', async ({ tempDir }) => {
    const { runsDir, post } = await setup({ tempDir });
    await failed(runsDir);
    await post({ path: '/api/runs/sandwright-a/resolve' });

    const reply = await post({ path: '/api/runs/sandwright-a/unresolve' });

    expect(JSON.parse(reply.body)).toEqual({
      ok: true,
      message: 'sandwright-a needs attention again.',
    });
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-a' })).toMatchObject({
      resolvedAt: null,
    });
  });

  it("returns the action's refusal as JSON", async ({ tempDir }) => {
    const { runsDir, post } = await setup({ tempDir });
    await failed(runsDir);

    const unresolved = await post({ path: '/api/runs/sandwright-a/unresolve' });
    const missing = await post({ path: '/api/runs/sandwright-b/resolve' });

    expect(unresolved.status).toBe(409);
    expect(JSON.parse(unresolved.body)).toEqual({
      ok: false,
      reason: "sandwright-a isn't resolved. Nothing to undo.",
    });
    expect(JSON.parse(missing.body)).toMatchObject({
      ok: false,
      reason: expect.stringContaining('No run sandwright-b'),
    });
  });

  it('refuses a POST without the Origin, or with another one', async ({ tempDir }) => {
    const { runsDir, port, post } = await setup({ tempDir });
    await failed(runsDir);
    const path = '/api/runs/sandwright-a/resolve';

    expect((await post({ path, origin: undefined })).status).toBe(403);
    expect((await post({ path, origin: 'http://evil.example' })).status).toBe(403);
    expect((await post({ path, origin: `http://localhost:${port + 1}` })).status).toBe(403);
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-a' })).toMatchObject({
      resolvedAt: null,
    });
  });

  it('refuses a POST without the token, or with a wrong one', async ({ tempDir }) => {
    const { runsDir, csrf, post } = await setup({ tempDir });
    await failed(runsDir);
    const path = '/api/runs/sandwright-a/resolve';

    expect((await post({ path, 'x-sandwright-csrf': undefined })).status).toBe(403);
    expect((await post({ path, 'x-sandwright-csrf': `${csrf}x` })).status).toBe(403);
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-a' })).toMatchObject({
      resolvedAt: null,
    });
  });

  it('refuses a body that is not JSON, too big, or holds other keys', async ({ tempDir }) => {
    const { runsDir, post } = await setup({ tempDir });
    await failed(runsDir);
    const path = '/api/runs/sandwright-a/resolve';

    expect((await post({ path, 'content-type': 'text/plain' })).status).toBe(415);
    expect((await post({ path, body: `{"reason":"${'a'.repeat(20_000)}"}` })).status).toBe(413);
    expect((await post({ path, body: '{"runId":"sandwright-b"}' })).status).toBe(400);
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-a' })).toMatchObject({
      resolvedAt: null,
    });
  });

  it('answers 401 to every write route from an unpaired device in LAN mode', async ({
    tempDir,
  }) => {
    const { runsDir, post } = await setup({ tempDir, lan: true });
    await failed(runsDir);

    expect((await post({ path: '/api/runs/sandwright-a/resolve' })).status).toBe(401);
    expect((await post({ path: '/api/runs/sandwright-a/unresolve' })).status).toBe(401);
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-a' })).toMatchObject({
      resolvedAt: null,
    });
  });

  it('keeps the write token out of the page another device gets in LAN mode', async ({
    tempDir,
  }) => {
    const { page } = await setup({ tempDir, lan: true });

    expect(page.status).toBe(200);
    expect(page.body).not.toContain('sandwright-csrf');
  });

  it('still answers GET routes, and refuses POST elsewhere', async ({ tempDir }) => {
    const { port, post } = await setup({ tempDir });
    const host = `localhost:${port}`;

    expect((await send({ port, method: 'GET', path: '/api/runs', headers: { host } })).status).toBe(
      200,
    );
    expect((await post({ path: '/api/runs' })).status).toBe(405);
  });
});
