import { request as httpRequest } from 'node:http';
import { openPairing } from '#/devices';
import { it } from '#/test-support';
import type { AccessEvent } from '#/access-log';
import { cloudflare, HOST, send } from './remote-fixture.ts';

const logger = () => {
  const accessLog = vi.fn<(event: AccessEvent) => void>();
  return { accessLog, events: () => accessLog.mock.calls.map(([event]) => event) };
};

describe('dashboard --remote access log', () => {
  it('logs a request with no identity, with the peer and no more', async ({ tempDir }) => {
    const { events, accessLog } = logger();
    const { port } = await cloudflare(tempDir, { accessLog });

    await send({ port, headers: { host: HOST } });

    expect(events()).toEqual([
      { at: expect.any(String), kind: 'refused', reason: 'no identity', peer: '127.0.0.1' },
    ]);
  });

  it('logs the client address Cloudflare names for a verified identity', async ({ tempDir }) => {
    const { events, accessLog } = logger();
    const { port, as } = await cloudflare(tempDir, { accessLog });

    await send({
      port,
      headers: { ...as('friend@example.com'), 'cf-connecting-ip': '203.0.113.7' },
    });

    expect(events()).toMatchObject([{ login: 'friend@example.com', peer: '203.0.113.7' }]);
  });

  it('never trusts the client address of a request with no verified identity', async ({
    tempDir,
  }) => {
    const { events, accessLog } = logger();
    const { port, token } = await cloudflare(tempDir, { accessLog });

    await send({ port, headers: { host: HOST, 'cf-connecting-ip': '203.0.113.7' } });
    await send({
      port,
      headers: {
        host: HOST,
        'cf-connecting-ip': '203.0.113.7',
        'cf-access-jwt-assertion': `${token('you@example.com')}x`,
      },
    });

    expect(events().map((each) => each.peer)).toEqual(['127.0.0.1', '127.0.0.1']);
  });

  it('logs the socket address when a verified request names no valid client address', async ({
    tempDir,
  }) => {
    const { events, accessLog } = logger();
    const { port, as } = await cloudflare(tempDir, { accessLog });

    await send({ port, headers: { ...as('friend@example.com'), 'cf-connecting-ip': 'not an ip' } });

    expect(events()).toMatchObject([{ peer: '127.0.0.1' }]);
  });

  it('logs the verified identity that is off the list', async ({ tempDir }) => {
    const { events, accessLog } = logger();
    const { port, as } = await cloudflare(tempDir, { accessLog });

    await send({ port, headers: as('friend@example.com') });

    expect(events()).toMatchObject([
      { kind: 'refused', reason: 'identity off the list', login: 'friend@example.com' },
    ]);
  });

  it('never logs a token, cookie or header value of a refused request', async ({ tempDir }) => {
    const { events, accessLog } = logger();
    const { port, token } = await cloudflare(tempDir, { accessLog });
    const bad = `${token('you@example.com')}x`;

    await send({
      port,
      headers: {
        host: HOST,
        'cf-access-jwt-assertion': bad,
        cookie: 'sandwright_session=sekrit-cookie',
        authorization: 'Bearer sekrit-bearer',
        'x-custom': 'sekrit-header',
      },
    });
    await send({
      port,
      headers: { host: 'evil.example.net', 'cf-access-jwt-assertion': bad, cookie: 'sekrit' },
    });

    const text = JSON.stringify(events());
    expect(events().map((each) => each.reason)).toEqual(['bad token', 'wrong host']);
    expect(text).not.toContain(bad.split('.')[1] ?? 'missing');
    expect(text).not.toContain('sekrit');
    expect(text).not.toContain('evil.example.net');
  });

  it('logs a wrong origin, a remote write and a request without a session', async ({ tempDir }) => {
    const { events, accessLog } = logger();
    const { port, as, pair } = await cloudflare(tempDir, { accessLog });
    const { cookie } = await pair('you@example.com');
    accessLog.mockClear();

    await send({
      port,
      path: '/api/pair',
      method: 'POST',
      headers: { ...as('you@example.com'), origin: 'https://evil.example.net' },
      body: { code: '000000', name: 'x' },
    });
    await send({
      port,
      path: '/api/pairing',
      method: 'POST',
      headers: { ...as('you@example.com'), cookie, origin: `https://${HOST}` },
      body: {},
    });
    await send({ port, path: '/api/runs', headers: as('you@example.com') });

    expect(events().map((each) => [each.reason, each.login])).toEqual([
      ['wrong origin', undefined],
      ['remote write', 'you@example.com'],
      ['no session', 'you@example.com'],
    ]);
  });

  it('logs a pairing as a session bound to the identity, and a wrong code', async ({ tempDir }) => {
    const { events, accessLog } = logger();
    const { port, as, pair, files } = await cloudflare(tempDir, { accessLog });

    await pair('you@example.com');
    const code = openPairing({ files, now: Date.now() });
    const wrong = code === '000000' ? '111111' : '000000';
    await send({
      port,
      path: '/api/pair',
      method: 'POST',
      headers: { ...as('you@example.com'), origin: `https://${HOST}` },
      body: { code: wrong, name: 'Phone' },
    });

    expect(events()).toMatchObject([
      { kind: 'paired', login: 'you@example.com', device: 'Laptop' },
      { kind: 'refused', reason: 'wrong code', login: 'you@example.com' },
    ]);
    expect(JSON.stringify(events())).not.toContain(code);
    expect(JSON.stringify(events())).not.toContain(wrong);
  });

  it('cuts an open live-update stream once its identity leaves remote.allow', async ({
    tempDir,
  }) => {
    const readAllow = vi.fn(async () => ['you@example.com']);
    const { port, as, pair } = await cloudflare(tempDir, { readAllow });
    const { cookie } = await pair('you@example.com');
    const open = Promise.withResolvers<boolean>();
    const ended = new Promise<number>((resolve, reject) => {
      const req = httpRequest(
        {
          host: '127.0.0.1',
          port,
          path: '/api/events',
          headers: { ...as('you@example.com'), cookie },
        },
        (res) => {
          res.resume();
          open.resolve(true);
          res.once('end', () => resolve(res.statusCode ?? 0));
        },
      );
      req.on('error', reject);
      req.end();
    });

    await open.promise;
    readAllow.mockImplementation(async () => []);

    await expect(ended).resolves.toBe(200);
  });
});
