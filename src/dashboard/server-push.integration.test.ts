import { mkdir, writeFile } from 'node:fs/promises';
import { request as httpRequest, type OutgoingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { it } from '#/test-support';
import { startDashboard } from './server.ts';
import type { PushControl } from './types.ts';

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
  new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = httpRequest({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () =>
        resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      );
    });
    req.on('error', reject);
    req.end(body);
  });

const setup = async (tempDir: string) => {
  const distDir = join(tempDir, 'dist');
  await mkdir(distDir, { recursive: true });
  await writeFile(join(distDir, 'index.html'), '<html><head><title>x</title></head></html>');
  const push: PushControl = {
    publicKey: async () => 'the-public-key',
    subscribe: vi.fn(async () => {}),
    unsubscribe: vi.fn(async () => {}),
  };
  const dashboard = await startDashboard({
    port: 0,
    version: '9.9.9',
    runsDir: join(tempDir, 'runs'),
    logsDir: join(tempDir, 'logs'),
    controlDir: join(tempDir, 'control'),
    distDir,
    push,
  });
  onTestFinished(() => dashboard.close());
  const { port } = dashboard;
  const host = `localhost:${port}`;
  const page = await send({ port, method: 'GET', path: '/', headers: { host } });
  const csrf = /name="sandwright-csrf" content="([^"]+)"/.exec(page.body)?.[1] ?? '';
  const post = ({
    path,
    body,
    headers = {},
  }: {
    path: string;
    body: unknown;
    headers?: OutgoingHttpHeaders;
  }) =>
    send({
      port,
      method: 'POST',
      path,
      body: JSON.stringify(body),
      headers: {
        host,
        origin: `http://${host}`,
        'content-type': 'application/json',
        'x-sandwright-csrf': csrf,
        ...headers,
      },
    });
  return { port, host, push, post };
};

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  keys: {
    p256dh: randomBytes(65).toString('base64url'),
    auth: randomBytes(16).toString('base64url'),
  },
};

describe('dashboard push', () => {
  it('gives the public key a phone subscribes with, never the private one', async ({ tempDir }) => {
    const { port, host } = await setup(tempDir);

    const reply = await send({ port, method: 'GET', path: '/api/push/key', headers: { host } });

    expect(JSON.parse(reply.body)).toEqual({ publicKey: 'the-public-key' });
  });

  it("keeps a phone's subscription and drops it on unsubscribe", async ({ tempDir }) => {
    const { push, post } = await setup(tempDir);

    expect((await post({ path: '/api/push/subscribe', body: subscription })).status).toBe(200);
    expect(push.subscribe).toHaveBeenCalledWith({
      endpoint: subscription.endpoint,
      ...subscription.keys,
      deviceId: 'local',
    });
    expect(
      (await post({ path: '/api/push/unsubscribe', body: { endpoint: subscription.endpoint } }))
        .status,
    ).toBe(200);
    expect(push.unsubscribe).toHaveBeenCalledWith(subscription.endpoint);
  });

  it('refuses a subscription that is no push service, has short keys or extra fields', async ({
    tempDir,
  }) => {
    const { push, post } = await setup(tempDir);
    const bad = [
      { ...subscription, endpoint: 'https://127.0.0.1/x' },
      { ...subscription, keys: { ...subscription.keys, p256dh: 'AAAA' } },
      { ...subscription, extra: 1 },
      { endpoint: subscription.endpoint },
    ];

    const statuses = await Promise.all(
      bad.map(async (body) => (await post({ path: '/api/push/subscribe', body })).status),
    );

    expect(statuses).toEqual([400, 400, 400, 400]);
    expect(push.subscribe).not.toHaveBeenCalled();
  });

  it('refuses a subscription without the page token or from another site', async ({ tempDir }) => {
    const { push, post } = await setup(tempDir);

    expect(
      (
        await post({
          path: '/api/push/subscribe',
          body: subscription,
          headers: { 'x-sandwright-csrf': 'no' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await post({
          path: '/api/push/subscribe',
          body: subscription,
          headers: { origin: 'https://evil.example' },
        })
      ).status,
    ).toBe(403);
    expect(push.subscribe).not.toHaveBeenCalled();
  });
});
