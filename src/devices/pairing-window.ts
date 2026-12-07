import { randomInt } from 'node:crypto';
import { MAX_WRONG_CODES, PAIRING_TTL_MS } from './constants.ts';
import { hashSecret, secretsMatch } from './hash-secret.ts';
import type { PairingWindow, PairOutcome } from './types.ts';

export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

export const formatCode = (code: string) => `${code.slice(0, 3)}-${code.slice(3)}`;

export const normalizeCode = (input: string) => input.replace(/\D/g, '');

export const openWindow = ({ code, now }: { code: string; now: number }): PairingWindow => ({
  codeHash: hashSecret(code),
  expiresAt: new Date(now + PAIRING_TTL_MS).toISOString(),
  wrongTries: 0,
});

export const isOpen = ({ window, now }: { window: PairingWindow | null; now: number }) =>
  window !== null && Date.parse(window.expiresAt) > now;

// Every outcome but an early wrong try closes the window: a code works once.
export const tryCode = ({
  window,
  code,
  now,
}: {
  window: PairingWindow | null;
  code: string;
  now: number;
}): { readonly outcome: PairOutcome; readonly window: PairingWindow | null } => {
  if (window === null || !isOpen({ window, now })) {
    return { outcome: 'closed', window: null };
  }
  if (secretsMatch({ given: normalizeCode(code), hash: window.codeHash })) {
    return { outcome: 'paired', window: null };
  }
  const wrongTries = window.wrongTries + 1;
  return wrongTries >= MAX_WRONG_CODES
    ? { outcome: 'closed', window: null }
    : { outcome: 'wrong', window: { ...window, wrongTries } };
};
