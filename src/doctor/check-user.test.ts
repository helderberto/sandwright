import { checkUser } from './check-user.ts';

describe('checkUser', () => {
  it('fails as root, since Claude Code refuses to skip permissions there', () => {
    expect(checkUser({ uid: 0 })).toMatchObject({
      id: 'user',
      status: 'fail',
      detail: expect.stringContaining('--dangerously-skip-permissions'),
      fix: 'run sandwright as a regular user',
    });
  });

  it('passes a regular user, and a platform without uids', () => {
    expect(checkUser({ uid: 501 })).toMatchObject({ status: 'ok' });
    expect(checkUser({ uid: null })).toMatchObject({ status: 'ok' });
  });
});
