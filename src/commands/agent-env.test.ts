import { agentEnv, agentLogin } from './agent-env.ts';

describe('agentEnv', () => {
  it('prefers the project file, then the machine file, then the host environment, key by key', () => {
    expect(
      agentEnv({
        project: { CLAUDE_CODE_OAUTH_TOKEN: 'project' },
        machine: { CLAUDE_CODE_OAUTH_TOKEN: 'machine', GH_TOKEN: 'machine-gh' },
        host: { GH_TOKEN: 'host-gh', ANTHROPIC_API_KEY: 'host-key' },
      }),
    ).toEqual({
      CLAUDE_CODE_OAUTH_TOKEN: 'project',
      ANTHROPIC_API_KEY: 'host-key',
      GH_TOKEN: 'machine-gh',
    });
  });

  it('keeps only the agent keys', () => {
    expect(
      agentEnv({
        project: { CLAUDE_CODE_OAUTH_TOKEN: 't', AWS_SECRET: 'x' },
        machine: {},
        host: {},
      }),
    ).toEqual({ CLAUDE_CODE_OAUTH_TOKEN: 't' });
  });

  it('skips empty values', () => {
    expect(
      agentEnv({
        project: { CLAUDE_CODE_OAUTH_TOKEN: '' },
        machine: { CLAUDE_CODE_OAUTH_TOKEN: 'machine' },
        host: {},
      }),
    ).toEqual({ CLAUDE_CODE_OAUTH_TOKEN: 'machine' });
  });

  it('fails without an agent login, naming both files', () => {
    expect(() => agentEnv({ project: {}, machine: { GH_TOKEN: 'g' }, host: {} })).toThrow(
      /\.sandwright\/\.env.*~\/\.config\/sandwright\/env/,
    );
  });
});

describe('agentLogin', () => {
  it('is the login the agent runs as: its OAuth token, else its API key', () => {
    expect(agentLogin({ CLAUDE_CODE_OAUTH_TOKEN: 'oauth', ANTHROPIC_API_KEY: 'key' })).toBe(
      'oauth',
    );
    expect(agentLogin({ ANTHROPIC_API_KEY: 'key', GH_TOKEN: 'gh' })).toBe('key');
  });
});
