import { makeTestKey, signHs256, signRs256, unsignedJwt } from '#/test-support';
import { cloudflareIdentity } from './cloudflare-identity.ts';

const NOW = Date.UTC(2026, 11, 9, 12, 0, 0);
const seconds = NOW / 1000;
const remote = {
  provider: 'cloudflare-access',
  hostname: 'agents.example.com',
  team: 'my-team',
  audience: 'aud-tag',
  allow: ['you@example.com'],
} as const;

const claims = (over: Record<string, unknown> = {}) => ({
  iss: 'https://my-team.cloudflareaccess.com',
  aud: ['aud-tag'],
  exp: seconds + 600,
  nbf: seconds - 60,
  email: 'you@example.com',
  ...over,
});

const certs = (...keys: readonly { jwk: object }[]) =>
  vi.fn<(url: string, init: { signal: AbortSignal }) => Promise<Response>>(async () =>
    Response.json({ keys: keys.map(({ jwk }) => ({ ...jwk, alg: 'RS256', use: 'sig' })) }),
  );

const identify = ({
  fetcher,
  token,
}: {
  fetcher: ReturnType<typeof certs>;
  token: string | undefined;
}) =>
  cloudflareIdentity({ remote, fetcher, now: () => NOW })({
    headers: { 'cf-access-jwt-assertion': token },
    remoteAddress: '127.0.0.1',
  });

describe('cloudflareIdentity', () => {
  it('returns the email of a valid token, fetching the keys from the team address', async () => {
    const key = makeTestKey('k1');
    const fetcher = certs(key);

    await expect(identify({ fetcher, token: signRs256({ key, payload: claims() }) })).resolves.toBe(
      'you@example.com',
    );
    expect(fetcher.mock.calls[0]?.[0]).toBe(
      'https://my-team.cloudflareaccess.com/cdn-cgi/access/certs',
    );
  });

  it('returns null with no token', async () => {
    await expect(
      identify({ fetcher: certs(makeTestKey('k1')), token: undefined }),
    ).resolves.toBeNull();
  });

  it('returns null for a token with an unknown kid', async () => {
    const key = makeTestKey('k1');
    const stranger = makeTestKey('other');

    await expect(
      identify({ fetcher: certs(key), token: signRs256({ key: stranger, payload: claims() }) }),
    ).resolves.toBeNull();
  });

  it('returns null for alg none and HS256 tokens', async () => {
    const key = makeTestKey('k1');
    const fetcher = certs(key);
    const hs = signHs256({ kid: 'k1', secret: 'x'.repeat(32), payload: claims() });

    await expect(
      identify({ fetcher, token: unsignedJwt({ kid: 'k1', payload: claims() }) }),
    ).resolves.toBeNull();
    await expect(identify({ fetcher, token: hs })).resolves.toBeNull();
  });

  it.each([
    ['expired', { exp: seconds - 3600 }],
    ['not yet valid', { nbf: seconds + 3600 }],
    ['for another audience', { aud: ['other'] }],
    ['from another issuer', { iss: 'https://evil.cloudflareaccess.com' }],
  ])('returns null for a token that is %s', async (_, over) => {
    const key = makeTestKey('k1');

    await expect(
      identify({ fetcher: certs(key), token: signRs256({ key, payload: claims(over) }) }),
    ).resolves.toBeNull();
  });

  it('returns null when Cloudflare cannot be reached', async () => {
    const key = makeTestKey('k1');
    const fetcher = vi.fn(async () => new Response('no', { status: 503 }));

    await expect(
      identify({ fetcher, token: signRs256({ key, payload: claims() }) }),
    ).resolves.toBeNull();
  });
});
