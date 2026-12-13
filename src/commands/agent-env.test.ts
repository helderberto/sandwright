import { claudeCode, codex, opencode } from '#/agents';
import { agentEnv, agentLogin } from './agent-env.ts';

describe('agentEnv', () => {
  it('prefers the project file, then the machine file, then the host environment, key by key', () => {
    expect(
      agentEnv({
        agent: claudeCode,
        model: 'm',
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
        model: 'm',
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
        model: 'm',
        project: { CLAUDE_CODE_OAUTH_TOKEN: '' },
        machine: { CLAUDE_CODE_OAUTH_TOKEN: 'machine' },
        host: {},
      }),
    ).toEqual({ CLAUDE_CODE_OAUTH_TOKEN: 'machine' });
  });

  it('fails without an agent login, naming both files', () => {
    expect(() =>
      agentEnv({
        agent: claudeCode,
        model: 'm',
        project: {},
        machine: { GH_TOKEN: 'g' },
        host: {},
      }),
    ).toThrow(/\.sandwright\/\.env.*~\/\.config\/sandwright\/env/);
  });
});

describe('agentEnv, for codex', () => {
  it('takes the OpenAI key, and refuses a run whose only login is Claude', () => {
    expect(
      agentEnv({
        agent: codex,
        model: 'm',
        project: {},
        machine: { OPENAI_API_KEY: 'k' },
        host: {},
      }),
    ).toEqual({ OPENAI_API_KEY: 'k' });
    expect(() =>
      agentEnv({
        agent: codex,
        model: 'm',
        project: { CLAUDE_CODE_OAUTH_TOKEN: 't' },
        machine: {},
        host: {},
      }),
    ).toThrow(/No codex login. Put OPENAI_API_KEY/);
  });

  it('needs no key when the plan login file is there', () => {
    expect(
      agentEnv({
        agent: codex,
        model: 'm',
        project: {},
        machine: {},
        host: {},
        loginFiles: codex.loginFiles,
      }),
    ).toEqual({});
  });
});

describe('agentEnv, for opencode', () => {
  const keys = { DEEPSEEK_API_KEY: 'd', MOONSHOT_API_KEY: 'm', ZHIPU_API_KEY: 'z', GH_TOKEN: 'g' };

  it('stages the key of the model provider and never another provider key', () => {
    expect(
      agentEnv({
        agent: opencode,
        model: 'deepseek/deepseek-v4-pro',
        project: {},
        machine: keys,
        host: {},
      }),
    ).toEqual({ DEEPSEEK_API_KEY: 'd', GH_TOKEN: 'g' });
    expect(
      agentEnv({
        agent: opencode,
        model: 'moonshotai/kimi-k3',
        project: {},
        machine: keys,
        host: {},
      }),
    ).toEqual({ MOONSHOT_API_KEY: 'm', GH_TOKEN: 'g' });
  });

  it('refuses a run without its provider key, even with other keys around', () => {
    expect(() =>
      agentEnv({
        agent: opencode,
        model: 'alibaba/qwen3.7-plus',
        project: {},
        machine: keys,
        host: {},
      }),
    ).toThrow(/No opencode login. Put DASHSCOPE_API_KEY in/);
  });
});

describe('agentEnv, by model', () => {
  const byModel = {
    ...claudeCode,
    loginKeys: ['A_KEY', 'B_KEY'],
    loginKeysFor: (model: string) => (model === 'a' ? ['A_KEY'] : ['B_KEY']),
  };

  it('stages the keys of the run model and no other agent key', () => {
    const project = { A_KEY: 'a', B_KEY: 'b', GH_TOKEN: 'g' };

    expect(agentEnv({ agent: byModel, model: 'a', project, machine: {}, host: {} })).toEqual({
      A_KEY: 'a',
      GH_TOKEN: 'g',
    });
    expect(agentEnv({ agent: byModel, model: 'b', project, machine: {}, host: {} })).toEqual({
      B_KEY: 'b',
      GH_TOKEN: 'g',
    });
  });

  it('refuses a run whose model has no key, naming only the keys it needs', () => {
    expect(() =>
      agentEnv({ agent: byModel, model: 'a', project: { B_KEY: 'b' }, machine: {}, host: {} }),
    ).toThrow(/Put A_KEY in/);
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
