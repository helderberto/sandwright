import { createDecipheriv, createECDH, createHmac } from 'node:crypto';

import { encryptPayload } from './encrypt-payload.ts';

// RFC 8291 Appendix A.
const PLAINTEXT = 'When I grow up, I want to be a watermelon';
const AS_PRIVATE = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw';
const UA_PRIVATE = 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94';
const UA_PUBLIC =
  'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';
const AUTH_SECRET = 'BTBZMqHH6r4Tts7J_aSIgg';
const SALT = 'DGv6ra1nlYgDCS1FRnbzlw';
const BODY =
  'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN';

const b64 = (text: string) => Buffer.from(text, 'base64url');

// HKDF written out from RFC 5869 with HMAC, so nothing here shares code with the encryption.
const hkdf = ({
  ikm,
  salt,
  info,
  length,
}: {
  ikm: Buffer;
  salt: Buffer;
  info: Buffer;
  length: number;
}) => {
  const prk = createHmac('sha256', salt).update(ikm).digest();
  const block = createHmac('sha256', prk)
    .update(Buffer.concat([info, Buffer.from([1])]))
    .digest();
  return block.subarray(0, length);
};

// The user agent's side: RFC 8291 section 3.4 for the keys, RFC 8188 for the record.
const decrypt = ({ body, uaPrivate, auth }: { body: Buffer; uaPrivate: Buffer; auth: Buffer }) => {
  const salt = body.subarray(0, 16);
  const recordSize = body.readUInt32BE(16);
  const idLength = body.readUInt8(20);
  const asPublic = body.subarray(21, 21 + idLength);
  const record = body.subarray(21 + idLength);
  const ua = createECDH('prime256v1');
  ua.setPrivateKey(uaPrivate);
  const ikm = hkdf({
    ikm: ua.computeSecret(asPublic),
    salt: auth,
    info: Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]),
    length: 32,
  });
  const decipher = createDecipheriv(
    'aes-128-gcm',
    hkdf({ ikm, salt, info: Buffer.from('Content-Encoding: aes128gcm\0'), length: 16 }),
    hkdf({ ikm, salt, info: Buffer.from('Content-Encoding: nonce\0'), length: 12 }),
  );
  decipher.setAuthTag(record.subarray(-16));
  const padded = Buffer.concat([decipher.update(record.subarray(0, -16)), decipher.final()]);
  expect(recordSize).toBe(4096);
  expect(padded.at(-1)).toBe(2);
  return padded.subarray(0, -1).toString();
};

describe('encryptPayload against RFC 8291', () => {
  it('produces the body of the Appendix A test vector', () => {
    const body = encryptPayload({
      payload: PLAINTEXT,
      p256dh: UA_PUBLIC,
      auth: AUTH_SECRET,
      entropy: { serverPrivate: b64(AS_PRIVATE), salt: b64(SALT) },
    });

    expect(body.toString('base64url')).toBe(BODY);
  });

  it('opens with an independent decrypt of the vector, using only the phone keys', () => {
    expect(decrypt({ body: b64(BODY), uaPrivate: b64(UA_PRIVATE), auth: b64(AUTH_SECRET) })).toBe(
      PLAINTEXT,
    );
  });

  it('opens with the same decrypt when the keys and salt are random', () => {
    const body = encryptPayload({ payload: PLAINTEXT, p256dh: UA_PUBLIC, auth: AUTH_SECRET });

    expect(decrypt({ body, uaPrivate: b64(UA_PRIVATE), auth: b64(AUTH_SECRET) })).toBe(PLAINTEXT);
  });
});
