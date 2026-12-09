import { authStamp } from './auth-stamp.ts';

const auth = (fields: object) =>
  JSON.stringify({
    tokens: { id_token: 'a', access_token: 'b', refresh_token: ['r', 't'].join('_') },
    last_refresh: '2026-12-08T10:00:00Z',
    ...fields,
  });

describe('authStamp', () => {
  it('is the moment the plan login was last refreshed', () => {
    expect(authStamp(auth({}))).toEqual(new Date('2026-12-08T10:00:00Z'));
  });

  it.each([
    ['not JSON', 'nope'],
    ['no last_refresh', auth({ last_refresh: undefined })],
    ['a bad last_refresh', auth({ last_refresh: 'yesterday' })],
    ['no tokens', auth({ tokens: undefined })],
    ['an empty refresh token', auth({ tokens: { refresh_token: '' } })],
  ])('is null for %s', (_, content) => {
    expect(authStamp(content)).toBeNull();
  });
});
