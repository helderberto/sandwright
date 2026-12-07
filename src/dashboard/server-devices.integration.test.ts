import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { join } from 'node:path';
import { pairDevice, readPairing } from '#/devices';
import { readRunRecord, writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { startDashboard } from './server.ts';

interface Reply {
  readonly status: number;
  readonly json: unknown;
  readonly text: string;
}

const send = ({
  port,
  path,
  method = 'GET',
  headers,
}: {
  port: number;
  path: string;
  method?: string;
  headers: Readonly<Record<string, string>>;
}) =>
  new Promise<Reply>((resolve, reject) => {
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({
          status: res.statusCode ?? 0,
          text,
          json:
            res.headers['content-type']?.includes('json') === true
              ? (JSON.parse(text) as unknown)
              : null,
        });
      });
    });
    req.on('error', reject);
    req.end(method === 'POST' ? '{}' : undefined);
  });

const setup = async ({ tempDir, lan = true }: { tempDir: string; lan?: boolean }) => {
  const files = {
    devicesFile: join(tempDir, 'devices.json'),
    pairingFile: join(tempDir, 'pairing.json'),
  };
  const distDir = join(tempDir, 'dist');
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<html><head></head></html>');
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir,
    lan: lan ? { hostnames: ['localhost', '127.0.0.1', 'my-mac.local'], devices: files } : null,
  });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  const local = `localhost:${port}`;
  const page = await send({ port, path: '/', headers: { host: local } });
  const csrf = /name="sandwright-csrf" content="([^"]+)"/.exec(page.text)?.[1] ?? '';
  const writeHeaders = {
    host: local,
    origin: `http://${local}`,
    'content-type': 'application/json',
    'x-sandwright-csrf': csrf,
  };
  const post = (path: string, headers = writeHeaders) =>
    send({ port, path, method: 'POST', headers });
  const get = (path: string, host = local) => send({ port, path, headers: { host } });
  return { port, files, post, get, writeHeaders, runsDir: join(tempDir, 'runs') };
};

describe('dashboard device routes', () => {
  it('lets this machine write in LAN mode, behind the write guard', async ({ tempDir }) => {
    const { post, runsDir } = await setup({ tempDir });
    await writeRunRecord({
      dir: runsDir,
      record: runRecord({ id: 'sandwright-a', status: 'failed', pid: 999_999 }),
    });

    expect((await post('/api/runs/sandwright-a/resolve')).status).toBe(200);
    expect(await readRunRecord({ dir: runsDir, id: 'sandwright-a' })).toMatchObject({
      resolvedReason: null,
    });
    expect((await readRunRecord({ dir: runsDir, id: 'sandwright-a' }))?.resolvedAt).not.toBeNull();
  });

  it('opens a pairing window from Settings, with the code and a QR code of its link', async ({
    tempDir,
  }) => {
    const { files, post, port } = await setup({ tempDir });

    const reply = await post('/api/pairing');

    expect(reply.status).toBe(200);
    const body = reply.json as { code: string; links: string[]; qr: string };
    expect(body.code).toMatch(/^\d{3}-\d{3}$/);
    expect(body.links).toEqual([`http://my-mac.local:${port}/?pair=${body.code.replace('-', '')}`]);
    expect(body.qr).toMatch(/^<svg/);
    expect(readPairing(files.pairingFile)).not.toBeNull();
  });

  it('lists paired devices without their hashes, and revokes one', async ({ tempDir }) => {
    const { files, post, get } = await setup({ tempDir });
    const code = ((await post('/api/pairing')).json as { code: string }).code;
    pairDevice({ files, code, name: 'iPhone', now: Date.now() });

    const listed = await get('/api/devices');
    const [device] = (listed.json as { devices: { id: string }[] }).devices;

    expect(listed.text).not.toContain('tokenHash');
    expect(listed.json).toMatchObject({ lan: true, devices: [{ name: 'iPhone' }] });
    expect((await post(`/api/devices/${device?.id ?? ''}/revoke`)).json).toEqual({
      ok: true,
      name: 'iPhone',
    });
    expect((await get('/api/devices')).json).toEqual({ lan: true, devices: [] });
    expect((await post('/api/devices/00000000/revoke')).status).toBe(404);
  });

  it('refuses pairing and revoking without the write token', async ({ tempDir }) => {
    const { post, writeHeaders } = await setup({ tempDir });
    const headers = { ...writeHeaders, 'x-sandwright-csrf': 'wrong' };

    expect((await post('/api/pairing', headers)).status).toBe(403);
    expect((await post('/api/devices/a1b2c3d4/revoke', headers)).status).toBe(403);
  });

  it('refuses Settings device routes off loopback', async ({ tempDir }) => {
    const { port, files, post, get, writeHeaders } = await setup({ tempDir });
    const remote = { ...writeHeaders, host: `my-mac.local:${port}` };

    expect((await post('/api/pairing', remote)).status).toBe(403);
    expect((await post('/api/devices/a1b2c3d4/revoke', remote)).status).toBe(403);
    expect((await get('/api/devices', `my-mac.local:${port}`)).status).toBe(403);
    expect(readPairing(files.pairingFile)).toBeNull();
  });

  it('says pairing needs --lan, without it', async ({ tempDir }) => {
    const { post, get } = await setup({ tempDir, lan: false });

    expect((await post('/api/pairing')).status).toBe(409);
    expect((await get('/api/devices')).json).toEqual({ lan: false, devices: [] });
  });
});
