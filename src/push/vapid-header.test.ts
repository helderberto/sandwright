import { generateKeyPairSync, verify } from 'node:crypto';

import { vapidAuthorization } from './vapid-header.ts';

const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const keys = {
  publicKey: pair.publicKey
    .export({ format: 'der', type: 'spki' })
    .subarray(-65)
    .toString('base64url'),
  privateJwk: pair.privateKey.export({ format: 'jwk' }),
};

const NOW = Date.parse('2026-01-10T08:00:00.000Z');

describe('vapidAuthorization', () => {
  const header = vapidAuthorization({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    keys,
    now: NOW,
  });
  const [token, key] = header.replace('vapid t=', '').split(', k=');
  const [head, claims, signature] = (token ?? '').split('.');

  it('carries the public key', () => {
    expect(key).toBe(keys.publicKey);
  });

  it('names the push service and expires within a day', () => {
    const body = JSON.parse(Buffer.from(claims ?? '', 'base64url').toString()) as {
      aud: string;
      exp: number;
    };

    expect(body.aud).toBe('https://fcm.googleapis.com');
    expect(body.exp).toBe(NOW / 1000 + 12 * 3600);
    expect(JSON.parse(Buffer.from(head ?? '', 'base64url').toString())).toEqual({
      typ: 'JWT',
      alg: 'ES256',
    });
  });

  it('is signed with the private key', () => {
    expect(
      verify(
        'sha256',
        Buffer.from(`${head}.${claims}`),
        { key: pair.publicKey, dsaEncoding: 'ieee-p1363' },
        Buffer.from(signature ?? '', 'base64url'),
      ),
    ).toBe(true);
  });
});
