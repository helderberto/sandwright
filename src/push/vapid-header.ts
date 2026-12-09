import { createPrivateKey, sign } from 'node:crypto';

import type { VapidKeys } from './types.ts';

const TTL_S = 12 * 3600;

const SUBJECT = 'https://github.com/helderberto/sandwright';

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

// RFC 8292: a signed token naming the push service, so it knows the sender.
export const vapidAuthorization = ({
  endpoint,
  keys,
  now,
}: {
  endpoint: string;
  keys: VapidKeys;
  now: number;
}): string => {
  const unsigned = [
    encode({ typ: 'JWT', alg: 'ES256' }),
    encode({
      aud: new URL(endpoint).origin,
      exp: Math.floor(now / 1000) + TTL_S,
      sub: SUBJECT,
    }),
  ].join('.');
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: createPrivateKey({ key: keys.privateJwk, format: 'jwk' }),
    dsaEncoding: 'ieee-p1363',
  }).toString('base64url');
  return `vapid t=${unsigned}.${signature}, k=${keys.publicKey}`;
};
