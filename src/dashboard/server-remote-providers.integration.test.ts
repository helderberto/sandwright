import { tailscaleIdentity } from '#/remote';
import { it } from '#/test-support';
import { send, setup } from './remote-fixture.ts';

describe('dashboard --remote with Tailscale Serve', () => {
  const TAILNET_HOST = 'box.tail1234.ts.net';
  const login = (value: string) => ({ host: TAILNET_HOST, 'tailscale-user-login': value });

  it('lets in the login tailscaled vouches for, and nobody else', async ({ tempDir }) => {
    const { port } = await setup({
      tempDir,
      remote: {
        config: { hostname: TAILNET_HOST, allow: ['you@example.com'] },
        check: tailscaleIdentity,
      },
    });

    expect((await send({ port, headers: login('you@example.com') })).status).toBe(200);
    expect((await send({ port, headers: login('friend@example.com') })).status).toBe(403);
    expect((await send({ port, headers: { host: TAILNET_HOST } })).status).toBe(401);
  });

  it('logs the Tailscale identity as the peer, and ignores a Cloudflare header', async ({
    tempDir,
  }) => {
    const accessLog = vi.fn();
    const { port } = await setup({
      tempDir,
      accessLog,
      remote: {
        config: { hostname: TAILNET_HOST, allow: ['you@example.com'] },
        provider: 'tailscale-serve',
        check: tailscaleIdentity,
      },
    });

    await send({
      port,
      headers: { ...login('friend@example.com'), 'cf-connecting-ip': '203.0.113.7' },
    });

    expect(accessLog).toHaveBeenCalledWith(
      expect.objectContaining({ login: 'friend@example.com', peer: 'friend@example.com' }),
    );
  });
});

describe('identity headers with remote off', () => {
  it('ignores them: a client can not claim an identity', async ({ tempDir }) => {
    const { port } = await setup({ tempDir, remote: null, lan: true });

    const reply = await send({
      port,
      path: '/api/runs',
      headers: {
        host: `my-mac.local:${port}`,
        'tailscale-user-login': 'you@example.com',
        'cf-access-jwt-assertion': 'a.b.c',
      },
    });

    expect(reply.status).toBe(401);
  });
});
