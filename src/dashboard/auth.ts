import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { TOKEN_COOKIE } from './constants.ts';

export type AuthDecision =
  | { readonly kind: 'allow' }
  | { readonly kind: 'deny' }
  | { readonly kind: 'setCookie'; readonly location: string; readonly cookie: string };

export const generateToken = () => randomBytes(24).toString('base64url');

// Hashing first gives timingSafeEqual equal lengths, so a wrong length leaks nothing either.
const digest = (text: string) => createHash('sha256').update(text).digest();

export const tokensMatch = ({ given, expected }: { given: string; expected: string }) =>
  given !== '' && timingSafeEqual(digest(given), digest(expected));

const cookieValue = (header: string | undefined) =>
  (header ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${TOKEN_COOKIE}=`))
    ?.slice(TOKEN_COOKIE.length + 1) ?? '';

const isApi = (pathname: string) => pathname === '/api' || pathname.startsWith('/api/');

// One rule in LAN mode, loopback included: the cookie, or the token in the link sandwright printed.
export const authorize = ({
  token,
  url,
  cookie,
}: {
  token: string;
  url: string;
  cookie: string | undefined;
}): AuthDecision => {
  if (tokensMatch({ given: cookieValue(cookie), expected: token })) {
    return { kind: 'allow' };
  }
  const parsed = new URL(url, 'http://localhost');
  if (!tokensMatch({ given: parsed.searchParams.get('token') ?? '', expected: token })) {
    return { kind: 'deny' };
  }
  if (isApi(parsed.pathname)) {
    return { kind: 'allow' };
  }
  const rest = new URLSearchParams([...parsed.searchParams].filter(([name]) => name !== 'token'));
  const query = rest.size > 0 ? `?${rest.toString()}` : '';
  return {
    kind: 'setCookie',
    location: `${parsed.pathname}${query}`,
    cookie: `${TOKEN_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/`,
  };
};
