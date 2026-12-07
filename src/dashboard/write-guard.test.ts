import { guardWrite } from './write-guard.ts';

const csrfToken = ['csrf', 'f'.repeat(24)].join('-');

const headers = {
  origin: 'http://localhost:4477',
  'x-sandwright-csrf': csrfToken,
  'content-type': 'application/json',
};

const guard = (overrides: Readonly<Record<string, string | undefined>>, lan = false) =>
  guardWrite({ headers: { ...headers, ...overrides }, port: 4477, csrfToken, lan });

describe('guardWrite', () => {
  it.each(['http://localhost:4477', 'http://127.0.0.1:4477'])(
    'lets in a request from %s with the token',
    (origin) => {
      expect(guard({ origin })).toBeNull();
    },
  );

  it('lets in JSON with a charset', () => {
    expect(guard({ 'content-type': 'application/json; charset=utf-8' })).toBeNull();
  });

  it.each([
    undefined,
    'null',
    'http://evil.example',
    'http://localhost:80',
    'https://localhost:4477',
    'http://localhost:4477/',
    'http://localhost.evil.example:4477',
    'http://LOCALHOST:4477',
  ])('refuses the Origin %s', (origin) => {
    expect(guard({ origin })).toEqual({ status: 403, error: 'Forbidden' });
  });

  it.each([undefined, '', 'wrong', `${csrfToken}x`])('refuses the token %s', (token) => {
    expect(guard({ 'x-sandwright-csrf': token })).toEqual({ status: 403, error: 'Forbidden' });
  });

  it.each([undefined, 'text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data'])(
    'refuses the content type %s',
    (type) => {
      expect(guard({ 'content-type': type })).toEqual({
        status: 415,
        error: 'Unsupported media type',
      });
    },
  );

  it('refuses every write in LAN mode, even one that passes every other check', () => {
    expect(guard({}, true)).toEqual({ status: 403, error: 'Forbidden' });
  });
});
