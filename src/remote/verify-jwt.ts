import { createPublicKey, verify } from 'node:crypto';
import { z } from 'zod';
import { CLOCK_SKEW_S, MIN_KEY_BITS } from './constants.ts';

export interface ParsedJwt {
  readonly kid: string;
  readonly signingInput: string;
  readonly signature: Buffer;
  readonly payload: unknown;
}

export type Verdict =
  { readonly ok: true; readonly login: string } | { readonly ok: false; readonly reason: string };

const SEGMENT = /^[A-Za-z0-9_-]+$/;

const HEADER = z.object({ alg: z.literal('RS256'), kid: z.string().min(1) });

const PAYLOAD = z.object({
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  exp: z.number(),
  nbf: z.number().optional(),
  email: z.string().optional(),
});

const decode = (segment: string): unknown => {
  try {
    return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }
};

// Only RS256 gets through: "none" and the HMAC family fail here, before any key is looked up.
export const parseJwt = (token: string): ParsedJwt | null => {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts.every((part) => SEGMENT.test(part))) {
    return null;
  }
  const [head = '', body = '', signature = ''] = parts;
  const header = HEADER.safeParse(decode(head));
  if (!header.success) {
    return null;
  }
  return {
    kid: header.data.kid,
    signingInput: `${head}.${body}`,
    signature: Buffer.from(signature, 'base64url'),
    payload: decode(body),
  };
};

const signedBy = ({ jwt, jwk }: { jwt: ParsedJwt; jwk: JsonWebKey }) => {
  try {
    const key = createPublicKey({ key: jwk, format: 'jwk' });
    return (
      key.asymmetricKeyType === 'rsa' &&
      (key.asymmetricKeyDetails?.modulusLength ?? 0) >= MIN_KEY_BITS &&
      verify('RSA-SHA256', Buffer.from(jwt.signingInput), key, jwt.signature)
    );
  } catch {
    return false;
  }
};

// The signature, issuer, audience and dates of a token: its email is the identity, or why not.
export const verifyJwt = ({
  jwt,
  jwk,
  issuer,
  audience,
  now,
}: {
  jwt: ParsedJwt;
  jwk: JsonWebKey;
  issuer: string;
  audience: string;
  now: number;
}): Verdict => {
  if (!signedBy({ jwt, jwk })) {
    return { ok: false, reason: 'bad signature' };
  }
  const payload = PAYLOAD.safeParse(jwt.payload);
  if (!payload.success) {
    return { ok: false, reason: 'bad claims' };
  }
  const { iss, aud, exp, nbf, email } = payload.data;
  const seconds = Math.floor(now / 1000);
  if (iss !== issuer) {
    return { ok: false, reason: 'wrong issuer' };
  }
  if (!(typeof aud === 'string' ? [aud] : aud).includes(audience)) {
    return { ok: false, reason: 'wrong audience' };
  }
  if (exp + CLOCK_SKEW_S <= seconds) {
    return { ok: false, reason: 'expired' };
  }
  if (nbf !== undefined && nbf - CLOCK_SKEW_S > seconds) {
    return { ok: false, reason: 'not yet valid' };
  }
  if (email === undefined || email.trim() === '') {
    return { ok: false, reason: 'no identity' };
  }
  return { ok: true, login: email.trim().toLowerCase() };
};
