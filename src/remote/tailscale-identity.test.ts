import { tailscaleIdentity } from './tailscale-identity.ts';

const headers = { 'tailscale-user-login': 'You@Example.com' };

describe('tailscaleIdentity', () => {
  it.each(['127.0.0.1', '::1', '::ffff:127.0.0.1'])(
    'trusts the header from tailscaled on %s',
    async (remoteAddress) => {
      await expect(tailscaleIdentity({ headers, remoteAddress })).resolves.toBe('you@example.com');
    },
  );

  it.each(['192.168.1.20', '100.64.0.7', '203.0.113.9', undefined])(
    'ignores the header from a peer at %s',
    async (remoteAddress) => {
      await expect(tailscaleIdentity({ headers, remoteAddress })).resolves.toBeNull();
    },
  );

  it('returns null without the header, or with an empty one', async () => {
    await expect(
      tailscaleIdentity({ headers: {}, remoteAddress: '127.0.0.1' }),
    ).resolves.toBeNull();
    await expect(
      tailscaleIdentity({ headers: { 'tailscale-user-login': ' ' }, remoteAddress: '127.0.0.1' }),
    ).resolves.toBeNull();
  });
});
