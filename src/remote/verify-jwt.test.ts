import { makeTestKey, signHs256, signRs256, unsignedJwt, type TestKey } from '#/test-support';
import { parseJwt, verifyJwt } from './verify-jwt.ts';

const NOW = Date.UTC(2026, 11, 9, 12, 0, 0);
const seconds = NOW / 1000;
const ISSUER = 'https://team.cloudflareaccess.com';
const AUDIENCE = 'aud-tag';

const claims = (over: Record<string, unknown> = {}) => ({
  iss: ISSUER,
  aud: [AUDIENCE],
  exp: seconds + 600,
  nbf: seconds - 600,
  email: 'You@Example.com',
  ...over,
});

const key = makeTestKey('k1');
const other = makeTestKey('k1');

const check = ({ token, signer = key }: { token: string; signer?: TestKey }) => {
  const jwt = parseJwt(token);
  return jwt === null
    ? 'unparsed'
    : verifyJwt({ jwt, jwk: signer.jwk, issuer: ISSUER, audience: AUDIENCE, now: NOW });
};

describe('verifyJwt', () => {
  it('returns the lowercase email of a valid token', () => {
    const token = signRs256({ key, payload: claims() });

    expect(check({ token })).toEqual({ ok: true, login: 'you@example.com' });
  });

  it('accepts an audience given as a string', () => {
    const token = signRs256({ key, payload: claims({ aud: AUDIENCE }) });

    expect(check({ token })).toMatchObject({ ok: true });
  });

  it.each([
    ['expired', claims({ exp: seconds - 120 }), 'expired'],
    ['missing exp', claims({ exp: undefined }), 'bad claims'],
    ['not yet valid', claims({ nbf: seconds + 120 }), 'not yet valid'],
    ['the wrong audience', claims({ aud: ['other'] }), 'wrong audience'],
    ['the wrong issuer', claims({ iss: 'https://evil.cloudflareaccess.com' }), 'wrong issuer'],
    ['no email', claims({ email: undefined }), 'no identity'],
  ])('refuses a token that is %s', (_, payload, reason) => {
    expect(check({ token: signRs256({ key, payload }) })).toEqual({ ok: false, reason });
  });

  it('allows a little clock skew on exp and nbf', () => {
    const token = signRs256({ key, payload: claims({ exp: seconds - 30, nbf: seconds + 30 }) });

    expect(check({ token })).toMatchObject({ ok: true });
  });

  it('refuses a token signed by another key', () => {
    const token = signRs256({ key: other, payload: claims() });

    expect(check({ token })).toEqual({ ok: false, reason: 'bad signature' });
  });

  it('refuses a token whose payload changed after signing', () => {
    const [head, , signature] = signRs256({ key, payload: claims() }).split('.');
    const forged = Buffer.from(JSON.stringify(claims({ email: 'evil@example.com' }))).toString(
      'base64url',
    );

    expect(check({ token: `${head}.${forged}.${signature}` })).toEqual({
      ok: false,
      reason: 'bad signature',
    });
  });
});

describe('parseJwt', () => {
  it('refuses alg none', () => {
    expect(parseJwt(unsignedJwt({ kid: 'k1', payload: claims() }))).toBeNull();
  });

  it('refuses HS256, even with a signature made from the public key', () => {
    const secret = JSON.stringify(key.jwk);

    expect(parseJwt(signHs256({ kid: 'k1', secret, payload: claims() }))).toBeNull();
  });

  it('refuses a token with no kid', () => {
    const token = signRs256({ key, payload: claims(), header: { kid: undefined } });

    expect(parseJwt(token)).toBeNull();
  });

  it.each(['', 'a.b', 'a.b.c.d', 'not a token', 'a..c'])('refuses %j', (token) => {
    expect(parseJwt(token)).toBeNull();
  });
});
