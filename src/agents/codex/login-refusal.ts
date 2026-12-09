import { isDeepStrictEqual } from 'node:util';
import { isObject, jwtClaims, type Claims } from './jwt-claims.ts';

type Json = Claims;

const TOKEN_FIELDS = ['id_token', 'access_token', 'refresh_token'] as const;
const AUTH_CLAIM = 'https://api.openai.com/auth';
const PROFILE_CLAIM = 'https://api.openai.com/profile';

const isToken = (key: string) => (TOKEN_FIELDS as readonly string[]).includes(key);

const parse = (content: string): Json | null => {
  try {
    const value: unknown = JSON.parse(content);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
};

const nested = (claims: Claims, key: string): Claims => {
  const value = claims[key];
  return isObject(value) ? value : {};
};

// Who a token names: the subject, the email and the ChatGPT account.
const whoOf = (claims: Claims) => ({
  sub: claims.sub,
  email: claims.email ?? nested(claims, PROFILE_CLAIM).email,
  account: nested(claims, AUTH_CLAIM).chatgpt_account_id,
});

// What a refresh leaves alone: everything but the three tokens and last_refresh.
const untouchedOf = (file: Json) => {
  const tokens = file.tokens;
  if (!isObject(tokens)) {
    return null;
  }
  return {
    rest: Object.entries(file).filter(([key]) => key !== 'last_refresh' && key !== 'tokens'),
    kept: Object.entries(tokens).filter(([key]) => !isToken(key)),
  };
};

const tokensOf = (file: Json): Json => (isObject(file.tokens) ? file.tokens : {});

const exp = (claims: Claims): number | null =>
  typeof claims.exp === 'number' && Number.isFinite(claims.exp) ? claims.exp : null;

const namesHost = ({ host, run }: { host: Claims; run: Claims }): boolean => {
  const mine = whoOf(host);
  const theirs = whoOf(run);
  return (
    typeof mine.sub === 'string' &&
    theirs.sub === mine.sub &&
    (theirs.email === undefined || theirs.email === mine.email) &&
    (theirs.account === undefined || theirs.account === mine.account)
  );
};

const tokenRefusal = ({
  name,
  host,
  run,
}: {
  name: 'id_token' | 'access_token';
  host: Claims | null;
  run: Claims | null;
}): string | null => {
  if (host === null || run === null) {
    return `the ${name} is not a well-formed token`;
  }
  if (!namesHost({ host, run })) {
    return `the ${name} names another account`;
  }
  const before = exp(host);
  const after = exp(run);
  if (before === null || after === null || after <= before) {
    return `the ${name} does not expire later than the host's`;
  }
  return null;
};

// Why the run's auth.json may not replace the host's, or null when it is the host's own login,
// rotated: a new refresh token, well-formed tokens for the same account that expire later, and
// nothing else changed. Reads the tokens without verifying them. The reason never holds a token.
export const loginRefusal = ({ host, run }: { host: string; run: string }): string | null => {
  const hostFile = parse(host);
  const runFile = parse(run);
  if (hostFile === null || runFile === null) {
    return 'a login file is not JSON';
  }
  const mine = untouchedOf(hostFile);
  const theirs = untouchedOf(runFile);
  if (mine === null || theirs === null) {
    return 'a login file has no tokens';
  }
  if (!isDeepStrictEqual(mine, theirs)) {
    return 'something besides the tokens and last_refresh changed';
  }
  const hostTokens = tokensOf(hostFile);
  const runTokens = tokensOf(runFile);
  const refresh = runTokens.refresh_token;
  if (typeof refresh !== 'string' || refresh === '' || refresh === hostTokens.refresh_token) {
    return 'the refresh token did not rotate';
  }
  return (
    tokenRefusal({
      name: 'id_token',
      host: jwtClaims(hostTokens.id_token),
      run: jwtClaims(runTokens.id_token),
    }) ??
    tokenRefusal({
      name: 'access_token',
      host: jwtClaims(hostTokens.access_token),
      run: jwtClaims(runTokens.access_token),
    })
  );
};
