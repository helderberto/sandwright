import { readFileSync, statSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { request as httpRequest, type IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { openPairing, revokeDevice } from '#/devices';
import { it } from '#/test-support';
import { startDashboard } from './server.ts';

interface Reply {
  readonly status: number;
  readonly headers: IncomingHttpHeaders;
  readonly body: string;
}

const DAY = 24 * 60 * 60 * 1000;

const send = ({
  port,
  path,
  method = 'GET',
  host = `my-mac.local:${port}`,
  cookie,
  body,
}: {
  port: number;
  path: string;
  method?: string;
  host?: string;
  cookie?: string;
  body?: unknown;
}) =>
  new Promise<Reply>((resolve, reject) => {
    const headers = {
      host,
      ...(cookie === undefined ? {} : { cookie }),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    };
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        }),
      );
    });
    req.on('error', reject);
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });

const setup = async (tempDir: string) => {
  const files = {
    devicesFile: join(tempDir, 'state', 'devices.json'),
    pairingFile: join(tempDir, 'state', 'pairing.json'),
  };
  const clock = { now: Date.parse('2026-12-07T10:00:00.000Z') };
  await mkdir(join(tempDir, 'logs'), { recursive: true });
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir: join(tempDir, 'dist'),
    lan: { hostnames: ['localhost', '127.0.0.1', 'my-mac.local', '192.168.1.20'], devices: files },
    now: () => clock.now,
    readReadiness: async () => ({
      ok: false,
      checks: [{ name: 'login:claude', ok: false, reason: 'not logged in' }],
    }),
  });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  const pair = (code: string, name = 'iPhone') =>
    send({ port, path: '/api/pair', method: 'POST', body: { code, name } });
  const runs = (cookie?: string) => send({ port, path: '/api/runs', cookie });
  return { port, files, clock, pair, runs };
};

const cookieOf = (reply: Reply) => reply.headers['set-cookie']?.[0]?.split(';')[0] ?? '';

describe('dashboard server in LAN mode', () => {
  it('turns another device away from the API with no session, yet serves it the page', async ({
    tempDir,
  }) => {
    const { port, runs } = await setup(tempDir);

    const api = await runs();

    expect(api.status).toBe(401);
    expect(JSON.parse(api.body)).toEqual({ error: 'Unauthorized' });
    expect((await send({ port, path: '/' })).status).toBe(200);
  });

  it('answers readiness to another device with no session', async ({ tempDir }) => {
    const { port } = await setup(tempDir);

    expect((await send({ port, path: '/api/health/ready' })).status).toBe(503);
  });

  it('gives another device with no session the status only, not the check names', async ({
    tempDir,
  }) => {
    const { port } = await setup(tempDir);

    const reply = await send({ port, path: '/api/health/ready' });

    expect(JSON.parse(reply.body)).toEqual({ ok: false });
    expect(reply.body).not.toContain('login:claude');
  });

  it('gives a paired device the checks', async ({ tempDir }) => {
    const { port, files, clock, pair } = await setup(tempDir);
    const cookie = cookieOf(await pair(openPairing({ files, now: clock.now })));

    const reply = await send({ port, path: '/api/health/ready', cookie });

    expect(JSON.parse(reply.body).checks).toHaveLength(1);
  });

  it('lets this machine in with no session', async ({ tempDir }) => {
    const { port } = await setup(tempDir);

    expect((await send({ port, path: '/api/runs', host: `localhost:${port}` })).status).toBe(200);
  });

  it('pairs with the code for a 30-day session cookie, storing only its hash', async ({
    tempDir,
  }) => {
    const { files, clock, pair, runs } = await setup(tempDir);
    const code = openPairing({ files, now: clock.now });

    const reply = await pair(code);
    const cookie = cookieOf(reply);
    const token = cookie.split('=')[1] ?? '';

    expect(reply.status).toBe(200);
    expect(reply.headers['set-cookie']).toEqual([
      `${cookie}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`,
    ]);
    expect(token).toMatch(/^[\w-]{43}$/);
    expect(readFileSync(files.devicesFile, 'utf8')).not.toContain(token);
    expect(statSync(files.devicesFile).mode & 0o777).toBe(0o600);
    expect(await runs(cookie)).toMatchObject({ status: 200, body: '{"runs":[]}' });
  });

  it('takes the code once', async ({ tempDir }) => {
    const { files, clock, pair } = await setup(tempDir);
    const code = openPairing({ files, now: clock.now });

    await pair(code);
    const again = await pair(code);

    expect(again.status).toBe(410);
    expect(again.headers['set-cookie']).toBeUndefined();
  });

  it('refuses the code after 5 minutes', async ({ tempDir }) => {
    const { files, clock, pair } = await setup(tempDir);
    const code = openPairing({ files, now: clock.now });
    clock.now += 5 * 60 * 1000;

    expect((await pair(code)).status).toBe(410);
  });

  it('closes the window on the fifth wrong code', async ({ tempDir }) => {
    const { files, clock, pair } = await setup(tempDir);
    const code = openPairing({ files, now: clock.now });
    const wrong = code === '000000' ? '111111' : '000000';

    const statuses = await [1, 2, 3, 4, 5].reduce<Promise<readonly number[]>>(
      async (done) => [...(await done), (await pair(wrong)).status],
      Promise.resolve([]),
    );

    expect(statuses).toEqual([401, 401, 401, 401, 410]);
    expect((await pair(code)).status).toBe(410);
  });

  it('turns away a wrong, expired or revoked session', async ({ tempDir }) => {
    const { files, clock, pair, runs } = await setup(tempDir);
    const cookie = cookieOf(await pair(openPairing({ files, now: clock.now })));

    expect((await runs('sandwright_session=wrong')).status).toBe(401);
    clock.now += 31 * DAY;
    expect((await runs(cookie)).status).toBe(401);
    clock.now -= 31 * DAY;
    expect((await runs(cookie)).status).toBe(200);
    revokeDevice({ files, ref: 'iPhone' });
    expect((await runs(cookie)).status).toBe(401);
  });

  it('refuses a pairing that is not JSON', async ({ tempDir }) => {
    const { port } = await setup(tempDir);

    const reply = await send({ port, path: '/api/pair', method: 'POST' });

    expect(reply.status).toBe(415);
  });

  it('answers to its LAN names, and refuses any other Host', async ({ tempDir }) => {
    const { port } = await setup(tempDir);

    expect((await send({ port, path: '/', host: `192.168.1.20:${port}` })).status).toBe(200);
    expect((await send({ port, path: '/', host: `evil.example:${port}` })).status).toBe(403);
  });
});
