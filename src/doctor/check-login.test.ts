import { claudeCode, codex, type Agent } from '#/agents';
import { checkLogin } from './check-login.ts';
import type { EnvSource } from './types.ts';

const TOKEN = 'sk-ant-oat01-not-a-real-token';
const PROJECT = '/home/me/app/.sandwright/.env';
const MACHINE = '/home/me/.config/sandwright/env';
const NOW = new Date('2026-12-09T12:00:00Z');

const input = ({
  files = {},
  modes = {},
  hostEnv = {},
  projectEnvFile = PROJECT,
  agent = claudeCode,
  model = 'm',
  present = [],
}: {
  present?: readonly string[];
  files?: Readonly<Record<string, EnvSource>>;
  modes?: Readonly<Record<string, number>>;
  hostEnv?: EnvSource;
  projectEnvFile?: string | null;
  agent?: Agent;
  model?: string;
}) => ({
  agent,
  model,
  projectEnvFile,
  machineEnvFile: MACHINE,
  hostEnv,
  home: '/home/me',
  now: NOW,
  readText: async () =>
    JSON.stringify({ tokens: { refresh_token: 'r_x' }, last_refresh: '2026-12-08T12:00:00Z' }),
  readEnvFile: (path: string) => files[path] ?? {},
  fileMode: async (path: string) => (present.includes(path) ? 0o100600 : (modes[path] ?? null)),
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

describe('checkLogin', () => {
  it('names the file the token comes from, never the token', async () => {
    const result = await checkLogin(
      input({
        files: { [MACHINE]: { CLAUDE_CODE_OAUTH_TOKEN: TOKEN } },
        modes: { [MACHINE]: 0o100600 },
      }),
    );

    expect(result).toEqual({
      id: 'login',
      label: 'Agent login',
      status: 'ok',
      detail: 'CLAUDE_CODE_OAUTH_TOKEN from ~/.config/sandwright/env',
      fix: null,
    });
    expect(JSON.stringify(result)).not.toContain(TOKEN);
  });

  it('follows the run precedence: project file, then machine file, then shell', async () => {
    await expect(
      checkLogin(
        input({
          files: {
            [PROJECT]: { CLAUDE_CODE_OAUTH_TOKEN: TOKEN },
            [MACHINE]: { CLAUDE_CODE_OAUTH_TOKEN: TOKEN },
          },
          hostEnv: { ANTHROPIC_API_KEY: TOKEN },
        }),
      ),
    ).resolves.toMatchObject({
      detail:
        'CLAUDE_CODE_OAUTH_TOKEN from .sandwright/.env, ANTHROPIC_API_KEY from your shell environment',
    });
  });

  it('skips empty values, like a run', async () => {
    await expect(
      checkLogin(
        input({
          files: { [PROJECT]: { CLAUDE_CODE_OAUTH_TOKEN: '' } },
          hostEnv: { CLAUDE_CODE_OAUTH_TOKEN: TOKEN },
        }),
      ),
    ).resolves.toMatchObject({
      detail: 'CLAUDE_CODE_OAUTH_TOKEN from your shell environment',
    });
  });

  it('fails without a login, with the setup steps', async () => {
    await expect(checkLogin(input({ projectEnvFile: null }))).resolves.toMatchObject({
      status: 'fail',
      detail:
        'no CLAUDE_CODE_OAUTH_TOKEN or ANTHROPIC_API_KEY in ~/.config/sandwright/env, your shell environment',
      fix: expect.stringContaining('claude setup-token'),
    });
  });

  it('warns when an env file can be read by other users', async () => {
    await expect(
      checkLogin(
        input({
          files: { [MACHINE]: { CLAUDE_CODE_OAUTH_TOKEN: TOKEN } },
          modes: { [MACHINE]: 0o100644 },
        }),
      ),
    ).resolves.toMatchObject({
      status: 'warn',
      detail:
        'CLAUDE_CODE_OAUTH_TOKEN from ~/.config/sandwright/env, but ~/.config/sandwright/env (mode 644) can be read by other users',
      fix: 'chmod 600 ~/.config/sandwright/env',
    });
  });

  describe('for codex', () => {
    const KEY = ['sk', 'proj', 'a'.repeat(24)].join('-');

    it('names the file the key comes from, never the key', async () => {
      const result = await checkLogin(
        input({
          agent: codex,
          files: { [MACHINE]: { OPENAI_API_KEY: KEY } },
          modes: { [MACHINE]: 0o100600 },
        }),
      );

      expect(result).toEqual({
        id: 'login',
        label: 'Agent login',
        status: 'ok',
        detail: 'OPENAI_API_KEY from ~/.config/sandwright/env',
        fix: null,
      });
      expect(JSON.stringify(result)).not.toContain(KEY);
    });

    it('fails when only a Claude login is there, saying where to put the key', async () => {
      const result = await checkLogin(
        input({ agent: codex, hostEnv: { CLAUDE_CODE_OAUTH_TOKEN: 'x' } }),
      );

      expect(result).toMatchObject({
        status: 'fail',
        detail:
          'no OPENAI_API_KEY in .sandwright/.env, ~/.config/sandwright/env, your shell environment, and no ChatGPT plan login at ~/.codex/auth.json',
        fix: codex.loginFix('~/.config/sandwright/env'),
      });
    });

    it('reports the plan login by its file, never its content', async () => {
      const result = await checkLogin(
        input({ agent: codex, present: ['/home/me/.codex/auth.json'] }),
      );

      expect(result).toEqual({
        id: 'login',
        label: 'Agent login',
        status: 'ok',
        detail: 'ChatGPT plan login from ~/.codex/auth.json',
        fix: null,
      });
    });

    it('reports the plan login and the key when both are there', async () => {
      const result = await checkLogin(
        input({
          agent: codex,
          present: ['/home/me/.codex/auth.json'],
          files: { [MACHINE]: { OPENAI_API_KEY: KEY } },
          modes: { [MACHINE]: 0o100600 },
        }),
      );

      expect(result).toMatchObject({
        status: 'ok',
        detail:
          'ChatGPT plan login from ~/.codex/auth.json, OPENAI_API_KEY from ~/.config/sandwright/env',
      });
    });
  });
});
