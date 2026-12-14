import { readinessMessage } from './readiness-to-phones.ts';

describe('readinessMessage', () => {
  it('names the checks that started failing and opens the dashboard', () => {
    const message = readinessMessage([
      { name: 'gh', ok: false, reason: 'not signed in' },
      { name: 'login:claude', ok: false, reason: 'not logged in' },
    ]);

    expect(message).toEqual({
      title: 'sandwright is not ready',
      body: 'Failing: gh, login:claude',
      url: '/',
    });
  });
});
