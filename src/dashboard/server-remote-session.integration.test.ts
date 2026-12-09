import { openPairing, pairDevice } from '#/devices';
import { it } from '#/test-support';
import { cloudflare, CLOUDFLARE, HOST, send, setup } from './remote-fixture.ts';

describe('dashboard --remote sessions', () => {
  it('serves the page to an identity on the list but no data until the device is paired', async ({
    tempDir,
  }) => {
    const { port, as } = await cloudflare(tempDir);

    expect((await send({ port, headers: as('you@example.com') })).status).toBe(200);
    expect((await send({ port, path: '/api/runs', headers: as('you@example.com') })).status).toBe(
      401,
    );
  });

  it('gives a Secure session on pairing, and then serves reads', async ({ tempDir }) => {
    const { port, as, pair } = await cloudflare(tempDir);

    const { reply, cookie } = await pair('you@example.com');
    const runs = await send({
      port,
      path: '/api/runs',
      headers: { ...as('you@example.com'), cookie },
    });

    expect(reply.status).toBe(200);
    expect(reply.headers['set-cookie']?.[0]).toMatch(/HttpOnly.*Secure/);
    expect(runs.status).toBe(200);
  });

  it('refuses a stolen session cookie used with another identity or no identity', async ({
    tempDir,
  }) => {
    const { port, as, pair } = await cloudflare(tempDir);
    const { cookie } = await pair('you@example.com');

    const other = await send({
      port,
      path: '/api/runs',
      headers: { ...as('other@example.com'), cookie },
    });
    const none = await send({ port, path: '/api/runs', headers: { host: HOST, cookie } });

    expect(other.status).toBe(401);
    expect(none.status).toBe(401);
  });

  it('refuses a session paired on the LAN when it comes through the tunnel', async ({
    tempDir,
  }) => {
    const { port, as, files } = await cloudflare(tempDir);
    const code = openPairing({ files, now: Date.now() });
    const { token } = pairDevice({ files, code, name: 'iPhone', now: Date.now() });

    const reply = await send({
      port,
      path: '/api/runs',
      headers: { ...as('you@example.com'), cookie: `sandwright_session=${token ?? ''}` },
    });

    expect(reply.status).toBe(401);
  });
  it('keeps a remote session read-only: every write is refused', async ({ tempDir }) => {
    const { port, as, pair } = await cloudflare(tempDir);
    const { cookie } = await pair('you@example.com');
    const headers = { ...as('you@example.com'), cookie, origin: `https://${HOST}` };

    const page = await send({ port, headers });
    const stop = await send({
      port,
      path: '/api/runs/20260101T000000-abc/stop',
      method: 'POST',
      headers,
      body: {},
    });
    const open = await send({ port, path: '/api/pairing', method: 'POST', headers, body: {} });
    const pause = await send({
      port,
      path: '/api/projects/0123456789ab/pause',
      method: 'POST',
      headers,
      body: {},
    });

    expect(page.text).not.toContain('sandwright-csrf');
    expect([stop.status, open.status, pause.status]).toEqual([403, 403, 403]);
  });

  it('refuses a write from another origin, even with a good identity', async ({ tempDir }) => {
    const { port, as } = await cloudflare(tempDir);

    const reply = await send({
      port,
      path: '/api/pair',
      method: 'POST',
      headers: { ...as('you@example.com'), origin: 'https://evil.example.net' },
      body: { code: '000000', name: 'x' },
    });

    expect(reply.status).toBe(403);
  });

  it('refuses a Host that is not the tunnel name', async ({ tempDir }) => {
    const { port, token } = await cloudflare(tempDir);

    const reply = await send({
      port,
      headers: { host: 'evil.example.net', 'cf-access-jwt-assertion': token('you@example.com') },
    });

    expect(reply.status).toBe(403);
  });

  it('still serves this machine on localhost, and refuses a proxied request naming it', async ({
    tempDir,
  }) => {
    const { port } = await cloudflare(tempDir);

    const own = await send({ port, headers: { host: `localhost:${port}` } });
    const proxied = await send({
      port,
      headers: { host: `localhost:${port}`, 'cf-connecting-ip': '203.0.113.9' },
    });

    expect(own.status).toBe(200);
    expect(proxied.status).toBe(403);
  });

  it('refuses to start with --lan too', async ({ tempDir }) => {
    await expect(
      setup({
        tempDir,
        lan: true,
        remote: { config: CLOUDFLARE, check: async () => null },
      }),
    ).rejects.toThrow(/--remote and --lan/);
  });
});
