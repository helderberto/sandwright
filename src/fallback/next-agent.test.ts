import { nextAgent } from './next-agent.ts';

const loggedIn = () => true;

describe('nextAgent', () => {
  it('picks the agent after the current one', () => {
    expect(
      nextAgent({ chain: ['claude-code', 'codex'], current: 'claude-code', hasLogin: loggedIn }),
    ).toBe('codex');
  });

  it('gives none after the last agent', () => {
    expect(
      nextAgent({ chain: ['claude-code', 'codex'], current: 'codex', hasLogin: loggedIn }),
    ).toBeNull();
  });

  it('skips an agent without a login', () => {
    expect(
      nextAgent({
        chain: ['claude-code', 'codex'],
        current: 'claude-code',
        hasLogin: (agent) => agent !== 'codex',
      }),
    ).toBeNull();
  });

  it('never goes back to an agent before the current one', () => {
    expect(
      nextAgent({ chain: ['codex', 'claude-code'], current: 'claude-code', hasLogin: loggedIn }),
    ).toBeNull();
  });
});
