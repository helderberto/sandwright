import { MIN_SECRET_LENGTH } from './constants.ts';
import { redact } from './redact.ts';

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A redact that also masks the secret values given: the agent's own tokens, whatever their shape.
// Values go first, longest first, so no part of one is left behind.
export const createRedact = (secrets: readonly string[]) => {
  const values = [...new Set(secrets.filter((secret) => secret.length >= MIN_SECRET_LENGTH))].sort(
    (a, b) => b.length - a.length,
  );
  const known = values.length === 0 ? null : new RegExp(values.map(escape).join('|'), 'g');
  return (text: string) => redact(known === null ? text : text.replace(known, '***'));
};
