import { claudeCode, codex } from '#/agents';
import { agentEnv, agentLogin } from './agent-env.ts';

describe('agentEnv', () => {
  it('prefers the project file, then the machine file, then the host environment, key by key', () => {
    expect(
      agentEnv({
        agent: claudeCode,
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
        agent: claudeCode,
        project: { CLAUDE_CODE_OAUTH_TOKEN: 't', AWS_SECRET: 'x' },
        machine: {},
        host: {},
      }),
    ).toEqual({ CLAUDE_CODE_OAUTH_TOKEN: 't' });
  });

  it('skips empty values', () => {
    expect(
      agentEnv({
        agent: claudeCode,
        project: { CLAUDE_CODE_OAUTH_TOKEN: '' },
        machine: { CLAUDE_CODE_OAUTH_TOKEN: 'machine' },
        host: {},
      }),
    ).toEqual({ CLAUDE_CODE_OAUTH_TOKEN: 'machine' });
  });

  it('fails without an agent login, naming both files', () => {
    expect(() =>
      agentEnv({ agent: claudeCode, project: {}, machine: { GH_TOKEN: 'g' }, host: {} }),
    ).toThrow(/\.sandwright\/\.env.*~\/\.config\/sandwright\/env/);
  });
});

describe('agentEnv, for codex', () => {
  it('takes the OpenAI key, and refuses a run whose only login is Claude', () => {
    expect(
      agentEnv({ agent: codex, project: {}, machine: { OPENAI_API_KEY: 'k' }, host: {} }),
    ).toEqual({ OPENAI_API_KEY: 'k' });
    expect(() =>
      agentEnv({ agent: codex, project: { CLAUDE_CODE_OAUTH_TOKEN: 't' }, machine: {}, host: {} }),
    ).toThrow(/No codex login. Put OPENAI_API_KEY/);
  });

  it('needs no key when the plan login file is there', () => {
    expect(
      agentEnv({
        agent: codex,
        project: {},
        machine: {},
        host: {},
        loginFiles: codex.loginFiles,
      }),
    ).toEqual({});
  });
});

describe('agentLogin', () => {
  it('is the login the agent runs as: its OAuth token, else its API key', () => {
    expect(
      agentLogin({
        agent: claudeCode,
        env: { CLAUDE_CODE_OAUTH_TOKEN: 'oauth', ANTHROPIC_API_KEY: 'key' },
      }),
    ).toBe('oauth');
    expect(
      agentLogin({ agent: claudeCode, env: { ANTHROPIC_API_KEY: 'key', GH_TOKEN: 'gh' } }),
    ).toBe('key');
  });

  it('is the key codex runs as', () => {
    expect(agentLogin({ agent: codex, env: { OPENAI_API_KEY: 'k' } })).toBe('k');
  });
});
