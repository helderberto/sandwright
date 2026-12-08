import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { join } from 'node:path';
import { readRunRecord, writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

const id = runRecord().id;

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
  new Promise<{ status: number; text: string }>((resolve, reject) => {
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

// A dashboard with an incomplete run, and a POST of a note to its continue route.
const setup = async ({ tempDir, lan = false }: { tempDir: string; lan?: boolean }) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.distDir, { recursive: true });
  await writeFile(join(dirs.distDir, 'index.html'), '<html><head></head></html>');
  await writeRunRecord({ dir: dirs.runsDir, record: runRecord({ status: 'incomplete' }) });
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
  // In LAN mode, the request comes from another device, by the machine's LAN name.
  const host = lan ? `my-mac.local:${port}` : `localhost:${port}`;
  const page = await send({ port, path: '/', headers: { host } });
  const csrf = /name="sandwright-csrf" content="([^"]+)"/.exec(page.text)?.[1] ?? '';
  const postNote = async ({ note, token = csrf }: { note: string; token?: string }) => {
    const reply = await send({
      port,
      path: `/api/runs/${id}/continue`,
      headers: {
        host,
        origin: `http://${host}`,
        'content-type': 'application/json',
        'x-sandwright-csrf': token,
      },
      body: JSON.stringify({ note }),
    });
    return { status: reply.status, json: JSON.parse(reply.text) as unknown };
  };
  const savedNote = async () => (await readRunRecord({ dir: dirs.runsDir, id }))?.note;
  return { postNote, savedNote };
};

describe('the continue route, with a note', () => {
  it('refuses a note over the cap, and keeps the record as it was', async ({ tempDir }) => {
    const { postNote, savedNote } = await setup({ tempDir });

    const reply = await postNote({ note: 'a'.repeat(2001) });

    expect(reply.status).toBe(409);
    expect(reply.json).toMatchObject({
      ok: false,
      reason: expect.stringContaining('over the cap'),
    });
    expect(await savedNote()).toBeNull();
  });

  it('reads a note of many-byte characters to its cap, not refusing it as too large', async ({
    tempDir,
  }) => {
    const { postNote } = await setup({ tempDir });

    const reply = await postNote({ note: '漢'.repeat(2001) });

    expect(reply.json).toMatchObject({
      ok: false,
      reason: expect.stringContaining('over the cap'),
    });
  });

  it('refuses a note without the write token', async ({ tempDir }) => {
    const { postNote, savedNote } = await setup({ tempDir });

    const reply = await postNote({ note: 'Use the v2 API', token: 'wrong' });

    expect(reply.status).toBe(403);
    expect(await savedNote()).toBeNull();
  });

  it('refuses a note from an unpaired device in LAN mode', async ({ tempDir }) => {
    const { postNote, savedNote } = await setup({ tempDir, lan: true });

    const reply = await postNote({ note: 'Use the v2 API' });

    expect(reply.status).toBe(401);
    expect(await savedNote()).toBeNull();
  });
});
