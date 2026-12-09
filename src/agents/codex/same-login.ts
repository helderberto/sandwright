import { isDeepStrictEqual } from 'node:util';

type Json = Record<string, unknown>;

const TOKEN_FIELDS = ['id_token', 'access_token', 'refresh_token'] as const;

const asObject = (value: unknown): Json | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : null;

const parse = (content: string): Json | null => {
  try {
    return asObject(JSON.parse(content));
  } catch {
    return null;
  }
};

// The id_token's payload, read without checking its signature: only to tell two logins apart.
const claimsOf = (idToken: unknown): { sub: unknown; email: unknown } | null => {
  if (typeof idToken !== 'string') {
    return null;
  }
  try {
    const payload = asObject(
      JSON.parse(Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8')),
    );
    return payload === null ? null : { sub: payload.sub, email: payload.email };
  } catch {
    return null;
  }
};

// What a refresh leaves alone: everything but the three tokens and last_refresh.
const identityOf = (file: Json) => {
  const tokens = asObject(file.tokens);
  if (tokens === null) {
    return null;
  }
  const rest = Object.fromEntries(
    Object.entries(file).filter(([key]) => key !== 'last_refresh' && key !== 'tokens'),
  );
  const kept = Object.fromEntries(Object.entries(tokens).filter(([key]) => !isToken(key)));
  return { rest, kept, claims: claimsOf(tokens.id_token) };
};

const isToken = (key: string) => (TOKEN_FIELDS as readonly string[]).includes(key);

// Whether the run's auth.json is the host's own login, refreshed: same account, subject, email,
// mode and key. A refresh may only change the tokens and last_refresh.
export const sameLogin = ({ host, run }: { host: string; run: string }): boolean => {
  const hostFile = parse(host);
  const runFile = parse(run);
  if (hostFile === null || runFile === null) {
    return false;
  }
  const mine = identityOf(hostFile);
  const theirs = identityOf(runFile);
  return (
    mine !== null &&
    theirs !== null &&
    mine.claims !== null &&
    theirs.claims !== null &&
    isDeepStrictEqual(mine, theirs)
  );
};
