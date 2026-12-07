import { mkdir } from 'node:fs/promises';
import { get, type IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { it } from '#/test-support';
import { startDashboard } from './server.ts';

interface Reply {
  readonly status: number;
  readonly headers: IncomingHttpHeaders;
  readonly body: string;
}

const token = 'test-token-0123456789';

const request = ({
  port,
  path,
  host = `localhost:${port}`,
  cookie,
}: {
  port: number;
  path: string;
  host?: string;
  cookie?: string;
}) =>
  new Promise<Reply>((resolve, reject) => {
    const headers = cookie === undefined ? { host } : { host, cookie };
    get({ host: '127.0.0.1', port, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        }),
      );
    }).on('error', reject);
  });

const setup = async (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
  };
  await mkdir(dirs.logsDir, { recursive: true });
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    ...dirs,
    lan: { token, hostnames: ['localhost', '127.0.0.1', 'my-mac.local', '192.168.1.20'] },
  });
  onTestFinished(() => dashboard.close());
  return dashboard.port;
};

describe('dashboard server in LAN mode', () => {
  it('turns away a request with no token', async ({ tempDir }) => {
    const port = await setup(tempDir);

    const page = await request({ port, path: '/' });
    const api = await request({ port, path: '/api/runs' });

    expect(page.status).toBe(401);
    expect(page.body).toContain('Open the link sandwright printed in the terminal');
    expect(api.status).toBe(401);
    expect(JSON.parse(api.body)).toEqual({ error: 'Unauthorized' });
  });

  it('trades the link token for a cookie, then lets the cookie in', async ({ tempDir }) => {
    const port = await setup(tempDir);

    const link = await request({ port, path: `/?token=${token}` });
    const cookie = link.headers['set-cookie']?.[0]?.split(';')[0] ?? '';

    expect(link.status).toBe(302);
    expect(link.headers.location).toBe('/');
    expect(link.headers['set-cookie']).toEqual([
      `sandwright_token=${token}; HttpOnly; SameSite=Strict; Path=/`,
    ]);
    expect(await request({ port, path: '/api/runs', cookie })).toMatchObject({
      status: 200,
      body: '{"runs":[]}',
    });
    expect((await request({ port, path: '/', cookie })).status).toBe(200);
  });

  it('turns away a wrong token or cookie', async ({ tempDir }) => {
    const port = await setup(tempDir);

    expect((await request({ port, path: '/?token=wrong' })).status).toBe(401);
    expect(
      (await request({ port, path: '/api/runs', cookie: 'sandwright_token=wrong' })).status,
    ).toBe(401);
  });

  it('answers to its LAN names, and refuses any other Host', async ({ tempDir }) => {
    const port = await setup(tempDir);
    const cookie = `sandwright_token=${token}`;

    expect(
      (await request({ port, path: '/api/health', host: `my-mac.local:${port}`, cookie })).status,
    ).toBe(200);
    expect(
      (await request({ port, path: '/api/health', host: `192.168.1.20:${port}`, cookie })).status,
    ).toBe(200);
    expect(
      (await request({ port, path: '/api/health', host: `evil.example:${port}`, cookie })).status,
    ).toBe(403);
  });
});
