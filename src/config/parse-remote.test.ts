import { parseRemote } from './parse-remote.ts';

const cloudflare = {
  provider: 'cloudflare-access',
  hostname: 'agents.example.com',
  team: 'my-team',
  audience: 'aud-tag',
  allow: ['You@Example.com'],
};

describe('parseRemote', () => {
  it('reads a Cloudflare Access setup and lowercases identities', () => {
    expect(parseRemote(cloudflare)).toEqual({ ...cloudflare, allow: ['you@example.com'] });
  });

  it('reads a Tailscale Serve setup', () => {
    const tailscale = {
      provider: 'tailscale-serve',
      hostname: 'box.tail1234.ts.net',
      allow: ['you@example.com'],
    };

    expect(parseRemote(tailscale)).toEqual(tailscale);
  });

  it.each([
    ['an empty allow list', { ...cloudflare, allow: [] }],
    ['a missing allow list', { ...cloudflare, allow: undefined }],
    ['a wildcard identity', { ...cloudflare, allow: ['*@example.com'] }],
    ['a bare domain', { ...cloudflare, allow: ['example.com'] }],
    ['an unknown provider', { ...cloudflare, provider: 'ngrok' }],
    ['a team that smuggles a host', { ...cloudflare, team: 'evil.com/x' }],
    ['no audience', { ...cloudflare, audience: undefined }],
    ['a hostname with a port', { ...cloudflare, hostname: 'agents.example.com:443' }],
    ['localhost as hostname', { ...cloudflare, hostname: 'localhost' }],
    ['an unknown key', { ...cloudflare, open: true }],
    ['a Cloudflare key on Tailscale', { ...cloudflare, provider: 'tailscale-serve' }],
  ])('refuses %s', (_, value) => {
    expect(() => parseRemote(value)).toThrow(/remote|unknown key/);
  });
});
