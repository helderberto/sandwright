import { claudeCode, opencode, type Agent } from '#/agents';
import { checkLogin } from './check-login.ts';
import type { EnvSource } from './types.ts';

const MACHINE = '/home/me/.config/sandwright/env';

const input = ({
  files = {},
  modes = {},
  agent = claudeCode,
  model,
}: {
  files?: Readonly<Record<string, EnvSource>>;
  modes?: Readonly<Record<string, number>>;
  agent?: Agent;
  model: string;
}) => ({
  agent,
  model,
  projectEnvFile: null,
  machineEnvFile: MACHINE,
  hostEnv: {},
  home: '/home/me',
  now: new Date('2026-12-09T12:00:00Z'),
  readText: async () => null,
  readEnvFile: (path: string) => files[path] ?? {},
  fileMode: async (path: string) => modes[path] ?? null,
});

describe('checkLogin, for opencode', () => {
  const KEY = ['sk', 'f'.repeat(24)].join('-');

  it('finds the key of the provider of the model, naming the file and never the value', async () => {
    const result = await checkLogin(
      input({
        agent: opencode,
        model: 'deepseek/deepseek-v4-pro',
        files: { [MACHINE]: { DEEPSEEK_API_KEY: KEY, MOONSHOT_API_KEY: 'other' } },
        modes: { [MACHINE]: 0o100600 },
      }),
    );

    expect(result).toMatchObject({
      status: 'ok',
      detail: 'DEEPSEEK_API_KEY from ~/.config/sandwright/env',
    });
    expect(JSON.stringify(result)).not.toContain(KEY);
  });

  it('fails when the key of the model provider is missing, with the fix', async () => {
    const result = await checkLogin(
      input({
        agent: opencode,
        model: 'moonshotai/kimi-k3',
        files: { [MACHINE]: { DEEPSEEK_API_KEY: KEY } },
      }),
    );

    expect(result.status).toBe('fail');
    expect(result.detail).toMatch(/^no MOONSHOT_API_KEY in /);
    expect(result.fix).toContain('MOONSHOT_API_KEY for moonshotai');
    expect(JSON.stringify(result)).not.toContain(KEY);
  });

  it('fails on a provider it does not support, listing the supported ones', async () => {
    const result = await checkLogin(input({ agent: opencode, model: 'openai/gpt-5' }));

    expect(result.status).toBe('fail');
    expect(result.detail).toContain('deepseek, alibaba, alibaba-cn, moonshotai');
  });
});

describe('checkLogin, by model', () => {
  const byModel: Agent = {
    ...claudeCode,
    loginKeys: ['A_KEY', 'B_KEY'],
    loginKeysFor: (model) => (model === 'a' ? ['A_KEY'] : ['B_KEY']),
    modelRefusal: (model) => (model === 'bad' ? `no such model ${model}` : null),
  };

  it('looks for the key of the run model alone', async () => {
    const files = { [MACHINE]: { A_KEY: 'x', B_KEY: 'y' } };

    expect((await checkLogin(input({ agent: byModel, model: 'a', files }))).detail).toBe(
      'A_KEY from ~/.config/sandwright/env',
    );
    expect((await checkLogin(input({ agent: byModel, model: 'b', files }))).detail).toBe(
      'B_KEY from ~/.config/sandwright/env',
    );
  });

  it('fails when the key of the run model is missing, whatever other keys are there', async () => {
    const result = await checkLogin(
      input({ agent: byModel, model: 'a', files: { [MACHINE]: { B_KEY: 'y' } } }),
    );

    expect(result.status).toBe('fail');
    expect(result.detail).toMatch(/^no A_KEY in /);
    expect(result.detail).not.toContain('B_KEY');
  });

  it('fails on a model the agent refuses, with its reason', async () => {
    const result = await checkLogin(input({ agent: byModel, model: 'bad' }));

    expect(result).toMatchObject({ status: 'fail', detail: 'no such model bad' });
    expect(result.fix).toContain('--model');
  });
});
