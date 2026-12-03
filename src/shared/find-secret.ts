import { MIN_SECRET_LENGTH, SECRET_PATTERN } from './constants.ts';

export const findSecret = ({ text, secrets }: { text: string; secrets: readonly string[] }) =>
  SECRET_PATTERN.test(text) ||
  secrets.some((secret) => secret.length >= MIN_SECRET_LENGTH && text.includes(secret));
