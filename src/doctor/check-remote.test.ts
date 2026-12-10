import type { CloudflareRemote, RemoteConfig } from '#/shared';
import { checkRemote } from './check-remote.ts';

const AUDIENCE = ['aud', 'tag', 'x'.repeat(12)].join('-');

const cloudflare: CloudflareRemote = {
  provider: 'cloudflare-access',
  hostname: 'agents.example.com',
  team: 'my-team',
  audience: AUDIENCE,
  allow: ['you@example.com'],
};

describe('checkRemote', () => {
  it('passes when remote is off', () => {
    expect(checkRemote(undefined)).toMatchObject({ id: 'remote', status: 'ok' });
  });

  it('passes a complete setup and prints no secret', () => {
    const result = checkRemote(cloudflare);

    expect(result.status).toBe('ok');
    expect(result.detail).toContain('agents.example.com');
    expect(JSON.stringify(result)).not.toContain(AUDIENCE);
  });

  it('passes a Tailscale setup', () => {
    expect(
      checkRemote({ provider: 'tailscale-serve', hostname: 'box.ts.net', allow: ['a@b.co'] }),
    ).toMatchObject({ status: 'ok' });
  });

  const BROKEN: readonly (readonly [string, RemoteConfig])[] = [
    ['an empty allow list', { ...cloudflare, allow: [] }],
    ['a wildcard identity', { ...cloudflare, allow: ['*@example.com'] }],
    ['a bare identity', { ...cloudflare, allow: ['everyone'] }],
    ['an empty audience', { ...cloudflare, audience: ' ' }],
    ['an empty team', { ...cloudflare, team: '' }],
    ['an empty hostname', { ...cloudflare, hostname: '' }],
  ];

  BROKEN.forEach(([name, remote]) => {
    it(`fails on ${name}: the dashboard could be reached without an identity`, () => {
      expect(checkRemote(remote)).toMatchObject({
        status: 'fail',
        detail: expect.stringContaining('without an identity'),
      });
    });
  });
});
