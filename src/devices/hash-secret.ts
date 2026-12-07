import { createHash, timingSafeEqual } from 'node:crypto';

export const hashSecret = (secret: string) => createHash('sha256').update(secret).digest('hex');

const HEX_LENGTH = 64;

export const secretsMatch = ({ given, hash }: { given: string; hash: string }) =>
  given !== '' &&
  hash.length === HEX_LENGTH &&
  timingSafeEqual(Buffer.from(hashSecret(given), 'hex'), Buffer.from(hash, 'hex'));
