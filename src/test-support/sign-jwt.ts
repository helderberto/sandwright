import { createHmac, createSign, generateKeyPairSync, type KeyObject } from 'node:crypto';

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

export interface TestKey {
  readonly kid: string;
  readonly jwk: JsonWebKey & { readonly kid: string };
  readonly privateKey: KeyObject;
}

// A key pair made at test time, so no key sits in the repo.
export const makeTestKey = (kid: string): TestKey => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  return { kid, jwk: { ...publicKey.export({ format: 'jwk' }), kid }, privateKey };
};

export const signRs256 = ({
  key,
  payload,
  header = {},
}: {
  key: TestKey;
  payload: Record<string, unknown>;
  header?: Record<string, unknown>;
}) => {
  const input = `${encode({ alg: 'RS256', kid: key.kid, ...header })}.${encode(payload)}`;
  const signature = createSign('RSA-SHA256')
    .update(input)
    .sign(key.privateKey)
    .toString('base64url');
  return `${input}.${signature}`;
};

export const signHs256 = ({
  kid,
  secret,
  payload,
}: {
  kid: string;
  secret: string;
  payload: Record<string, unknown>;
}) => {
  const input = `${encode({ alg: 'HS256', kid })}.${encode(payload)}`;
  return `${input}.${createHmac('sha256', secret).update(input).digest('base64url')}`;
};

export const unsignedJwt = ({ kid, payload }: { kid: string; payload: Record<string, unknown> }) =>
  `${encode({ alg: 'none', kid })}.${encode(payload)}.`;
