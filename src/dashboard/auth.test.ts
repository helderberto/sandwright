import { authorize, generateToken, tokensMatch } from './auth.ts';

const token = 'tok-123_abc';

describe('generateToken', () => {
  it('makes a fresh URL-safe token each time', () => {
    const first = generateToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(generateToken()).not.toBe(first);
  });
});

describe('tokensMatch', () => {
  it('matches only the same token', () => {
    expect(tokensMatch({ given: token, expected: token })).toBe(true);
    expect(tokensMatch({ given: 'tok-123_abd', expected: token })).toBe(false);
    expect(tokensMatch({ given: 'short', expected: token })).toBe(false);
    expect(tokensMatch({ given: '', expected: token })).toBe(false);
  });
});

describe('authorize', () => {
  const check = (url: string, cookie?: string) => authorize({ token, url, cookie });

  it('allows a request with the cookie', () => {
    expect(check('/api/runs', `theme=dark; sandwright_token=${token}`)).toEqual({ kind: 'allow' });
  });

  it('trades a page link with the token for the cookie, and drops the token from the URL', () => {
    expect(check(`/runs/a?token=${token}&tab=log`)).toEqual({
      kind: 'setCookie',
      location: '/runs/a?tab=log',
      cookie: `sandwright_token=${token}; HttpOnly; SameSite=Strict; Path=/`,
    });
    expect(check(`/?token=${token}`)).toMatchObject({ location: '/' });
  });

  it('allows an API request with the token, with no redirect', () => {
    expect(check(`/api/runs?token=${token}`)).toEqual({ kind: 'allow' });
  });

  it.each([
    ['nothing', '/', undefined],
    ['a wrong token', '/?token=nope', undefined],
    ['a wrong cookie', '/api/runs', 'sandwright_token=nope'],
    ['an empty cookie', '/api/runs', 'sandwright_token='],
    ['a cookie under another name', '/api/runs', `token=${token}`],
  ])('denies %s', (_, url, cookie) => {
    expect(check(url, cookie)).toEqual({ kind: 'deny' });
  });
});
