import { loginRefusal } from './login-refusal.ts';

const jwt = (claims: object) =>
  [
    Buffer.from('{"alg":"RS256"}').toString('base64url'),
    Buffer.from(JSON.stringify(claims)).toString('base64url'),
    'sig',
  ].join('.');

const idToken = (claims: object = {}) =>
  jwt({ sub: 'user-1', email: 'me@example.com', exp: 100, ...claims });

const accessToken = (claims: object = {}) =>
  jwt({
    sub: 'user-1',
    exp: 100,
    'https://api.openai.com/auth': { chatgpt_account_id: 'acct-1' },
    ...claims,
  });

const auth = ({
  tokens = {},
  ...rest
}: { tokens?: Record<string, unknown> } & Record<string, unknown> = {}) =>
  JSON.stringify({
    auth_mode: 'chatgpt',
    OPENAI_API_KEY: null,
    tokens: {
      id_token: idToken(),
      access_token: accessToken(),
      refresh_token: 'r1',
      account_id: 'acct-1',
      ...tokens,
    },
    last_refresh: '2026-12-01T10:00:00Z',
    ...rest,
  });

const rotated = ({
  tokens = {},
  ...rest
}: { tokens?: Record<string, unknown> } & Record<string, unknown> = {}) =>
  auth({
    tokens: {
      id_token: idToken({ exp: 200 }),
      access_token: accessToken({ exp: 200 }),
      refresh_token: 'r2',
      ...tokens,
    },
    last_refresh: '2026-12-05T10:00:00Z',
    ...rest,
  });

describe('loginRefusal', () => {
  it('accepts a rotation: new tokens for the same account that expire later', () => {
    expect(loginRefusal({ host: auth(), run: rotated() })).toBeNull();
  });

  it.each([
    ['a different account_id', rotated({ tokens: { account_id: 'acct-2' } }), 'besides'],
    ['an added API key', rotated({ OPENAI_API_KEY: ['sk', 'a'.repeat(24)].join('-') }), 'besides'],
    ['a changed auth mode', rotated({ auth_mode: 'apikey' }), 'besides'],
    ['an added field', rotated({ personal_access_token: 'p' }), 'besides'],
    ['no tokens', JSON.stringify({ auth_mode: 'chatgpt' }), 'no tokens'],
    ['not JSON', 'nope', 'not JSON'],
    [
      'the original id_token with a bumped last_refresh and a new refresh token',
      rotated({ tokens: { id_token: idToken() } }),
      'id_token does not expire later',
    ],
    [
      'an unchanged refresh token',
      rotated({ tokens: { refresh_token: 'r1' } }),
      'refresh token did not rotate',
    ],
    ['a missing refresh token', rotated({ tokens: { refresh_token: '' } }), 'did not rotate'],
    [
      'an id_token that is not a token',
      rotated({ tokens: { id_token: 'nope' } }),
      'id_token is not a well-formed',
    ],
    [
      'an access_token that is not a token',
      rotated({ tokens: { access_token: 'garbage' } }),
      'access_token is not a well-formed',
    ],
    [
      'an id_token of another subject',
      rotated({ tokens: { id_token: idToken({ sub: 'user-2', exp: 200 }) } }),
      'id_token names another account',
    ],
    [
      'an id_token of another email',
      rotated({ tokens: { id_token: idToken({ email: 'you@example.com', exp: 200 }) } }),
      'id_token names another account',
    ],
    [
      'an access_token of another subject',
      rotated({ tokens: { access_token: accessToken({ sub: 'user-2', exp: 200 }) } }),
      'access_token names another account',
    ],
    [
      'an access_token of another ChatGPT account',
      rotated({
        tokens: {
          access_token: accessToken({
            exp: 200,
            'https://api.openai.com/auth': { chatgpt_account_id: 'acct-2' },
          }),
        },
      }),
      'access_token names another account',
    ],
    [
      'an access_token that expires no later',
      rotated({ tokens: { access_token: accessToken({ exp: 100 }) } }),
      'access_token does not expire later',
    ],
    [
      'an id_token with no expiry',
      rotated({ tokens: { id_token: jwt({ sub: 'user-1', email: 'me@example.com' }) } }),
      'id_token does not expire later',
    ],
  ])('refuses %s', (_, run, reason) => {
    expect(loginRefusal({ host: auth(), run })).toContain(reason);
  });

  it('refuses when the host file is no login either', () => {
    expect(loginRefusal({ host: 'garbage', run: rotated() })).toContain('not JSON');
  });

  it('refuses when the host tokens are not well-formed', () => {
    const host = auth({ tokens: { access_token: 'x' } });

    expect(loginRefusal({ host, run: rotated() })).toContain('access_token is not a well-formed');
  });

  it('never puts a token in the reason', () => {
    const run = rotated({ tokens: { refresh_token: 'r1-secret', id_token: 'leaky-token' } });

    expect(loginRefusal({ host: auth(), run })).not.toContain('leaky-token');
  });
});
