import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const generateToken = () => randomBytes(24).toString('base64url');

// Hashing first gives timingSafeEqual equal lengths, so a wrong length leaks nothing either.
const digest = (text: string) => createHash('sha256').update(text).digest();

export const tokensMatch = ({ given, expected }: { given: string; expected: string }) =>
  given !== '' && timingSafeEqual(digest(given), digest(expected));
