import { fallbackLogins } from './fallback-logins.ts';

const key = ['sk', 'test', 'f'.repeat(24)].join('_');

describe('fallbackLogins', () => {
  it('keeps the logins of the fallback agents that have one', async () => {
    const warn = vi.fn();

    const found = await fallbackLogins({
      agents: ['codex'],
      login: async () => ({ OPENAI_API_KEY: key }),
      warn,
    });

    expect(found).toEqual({ secrets: { OPENAI_API_KEY: key }, loggedIn: ['codex'] });
    expect(warn).not.toHaveBeenCalled();
  });

  it('skips an agent without a login, with a warning', async () => {
    const warn = vi.fn();

    const found = await fallbackLogins({
      agents: ['codex'],
      login: async () => {
        throw new Error('No codex login.');
      },
      warn,
    });

    expect(found).toEqual({ secrets: {}, loggedIn: [] });
    expect(warn).toHaveBeenCalledWith(
      'sandwright: the fallback chain skips codex, which has no login. No codex login.',
    );
  });
});
