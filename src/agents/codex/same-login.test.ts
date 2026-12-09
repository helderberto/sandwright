import { sameLogin } from './same-login.ts';

const jwt = (claims: object) =>
  ['h', Buffer.from(JSON.stringify(claims)).toString('base64url'), 's'].join('.');

const auth = ({
  tokens = {},
  ...rest
}: { tokens?: Record<string, unknown> } & Record<string, unknown> = {}) =>
  JSON.stringify({
    auth_mode: 'chatgpt',
    OPENAI_API_KEY: null,
    tokens: {
      id_token: jwt({ sub: 'user-1', email: 'me@example.com', exp: 1 }),
      access_token: 'a1',
      refresh_token: 'r1',
      account_id: 'acct-1',
      ...tokens,
    },
    last_refresh: '2026-12-01T10:00:00Z',
    ...rest,
  });

describe('sameLogin', () => {
  it('accepts a refresh: new tokens, new claims timing, new last_refresh', () => {
    const refreshed = auth({
      tokens: {
        id_token: jwt({ sub: 'user-1', email: 'me@example.com', exp: 99 }),
        access_token: 'a2',
        refresh_token: 'r2',
      },
      last_refresh: '2026-12-05T10:00:00Z',
    });

    expect(sameLogin({ host: auth(), run: refreshed })).toBe(true);
  });

  it.each([
    ['a different account_id', auth({ tokens: { account_id: 'acct-2' } })],
    [
      'a different id_token subject',
      auth({ tokens: { id_token: jwt({ sub: 'user-2', email: 'me@example.com' }) } }),
    ],
    [
      'a different id_token email',
      auth({ tokens: { id_token: jwt({ sub: 'user-1', email: 'you@example.com' }) } }),
    ],
    ['an id_token that is not a token', auth({ tokens: { id_token: 'nope' } })],
    ['an added API key', auth({ OPENAI_API_KEY: ['sk', 'proj', 'a'.repeat(24)].join('-') })],
    ['a changed auth mode', auth({ auth_mode: 'apikey' })],
    ['an added field', auth({ personal_access_token: 'p' })],
    ['no tokens', JSON.stringify({ auth_mode: 'chatgpt' })],
    ['not JSON', 'nope'],
  ])('refuses %s', (_, run) => {
    expect(sameLogin({ host: auth(), run })).toBe(false);
  });

  it('refuses when the host file is no login either', () => {
    expect(sameLogin({ host: 'garbage', run: auth() })).toBe(false);
  });
});
