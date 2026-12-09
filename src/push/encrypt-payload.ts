import { createCipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto';

const RECORD_SIZE = 4096;
const LAST_RECORD_DELIMITER = Buffer.from([2]);

const expand = ({
  secret,
  salt,
  info,
  length,
}: {
  secret: Buffer;
  salt: Buffer;
  info: Buffer;
  length: number;
}) => Buffer.from(hkdfSync('sha256', secret, salt, info, length));

const senderKey = ({
  ephemeral,
  entropy,
}: {
  ephemeral: ReturnType<typeof createECDH>;
  entropy: { readonly serverPrivate: Buffer } | undefined;
}): Buffer => {
  if (entropy === undefined) {
    return ephemeral.generateKeys();
  }
  ephemeral.setPrivateKey(entropy.serverPrivate);
  return ephemeral.getPublicKey();
};

// RFC 8291: the body a push service carries to a phone, readable only with the phone's keys.
export const encryptPayload = ({
  payload,
  p256dh,
  auth,
  entropy,
}: {
  payload: string;
  // The phone's public key and auth secret, base64url.
  p256dh: string;
  auth: string;
  // The sender's private key and the salt. Only tests fix them, to match a published vector.
  entropy?: { readonly serverPrivate: Buffer; readonly salt: Buffer };
}): Buffer => {
  const phoneKey = Buffer.from(p256dh, 'base64url');
  const ephemeral = createECDH('prime256v1');
  const serverKey = senderKey({ ephemeral, entropy });
  const key = expand({
    secret: ephemeral.computeSecret(phoneKey),
    salt: Buffer.from(auth, 'base64url'),
    info: Buffer.concat([Buffer.from('WebPush: info\0'), phoneKey, serverKey]),
    length: 32,
  });
  const salt = entropy?.salt ?? randomBytes(16);
  const cipher = createCipheriv(
    'aes-128-gcm',
    expand({ secret: key, salt, info: Buffer.from('Content-Encoding: aes128gcm\0'), length: 16 }),
    expand({ secret: key, salt, info: Buffer.from('Content-Encoding: nonce\0'), length: 12 }),
  );
  const sealed = Buffer.concat([
    cipher.update(Buffer.concat([Buffer.from(payload), LAST_RECORD_DELIMITER])),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  const header = Buffer.alloc(5);
  header.writeUInt32BE(RECORD_SIZE);
  header.writeUInt8(serverKey.length, 4);
  return Buffer.concat([salt, header, serverKey, sealed]);
};
