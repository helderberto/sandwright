import { createDecipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto';

import { encryptPayload } from './encrypt-payload.ts';

// The phone's side of RFC 8291, to prove the body opens with the phone's keys.
const decrypt = ({
  body,
  phone,
  auth,
}: {
  body: Buffer;
  phone: ReturnType<typeof createECDH>;
  auth: Buffer;
}) => {
  const salt = body.subarray(0, 16);
  const serverKey = body.subarray(21, 21 + body.readUInt8(20));
  const sealed = body.subarray(21 + serverKey.length);
  const key = Buffer.from(
    hkdfSync(
      'sha256',
      phone.computeSecret(serverKey),
      auth,
      Buffer.concat([Buffer.from('WebPush: info\0'), phone.getPublicKey(), serverKey]),
      32,
    ),
  );
  const derive = (info: string, length: number) =>
    Buffer.from(hkdfSync('sha256', key, salt, Buffer.from(info), length));
  const decipher = createDecipheriv(
    'aes-128-gcm',
    derive('Content-Encoding: aes128gcm\0', 16),
    derive('Content-Encoding: nonce\0', 12),
  );
  decipher.setAuthTag(sealed.subarray(-16));
  return Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]);
};

describe('encryptPayload', () => {
  const phone = createECDH('prime256v1');
  phone.generateKeys();
  const auth = randomBytes(16);
  const keys = {
    p256dh: phone.getPublicKey().toString('base64url'),
    auth: auth.toString('base64url'),
  };

  it('makes a body only the phone can open', () => {
    const body = encryptPayload({ payload: 'Morning report', ...keys });

    expect(decrypt({ body, phone, auth }).toString()).toBe('Morning report\u0002');
  });

  it('names the record size and the sender key in its header', () => {
    const body = encryptPayload({ payload: 'x', ...keys });

    expect(body.readUInt32BE(16)).toBe(4096);
    expect(body[20]).toBe(65);
  });

  it('differs on every call', () => {
    expect(encryptPayload({ payload: 'x', ...keys })).not.toEqual(
      encryptPayload({ payload: 'x', ...keys }),
    );
  });
});
