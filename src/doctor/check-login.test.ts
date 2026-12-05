import { checkLogin } from './check-login.ts';
import type { EnvSource } from './types.ts';

const TOKEN = 'sk-ant-oat01-not-a-real-token';
const PROJECT = '/home/me/app/.sandwright/.env';
const MACHINE = '/home/me/.config/sandwright/env';

const input = ({
  files = {},
  modes = {},
  hostEnv = {},
  projectEnvFile = PROJECT,
}: {
  files?: Readonly<Record<string, EnvSource>>;
  modes?: Readonly<Record<string, number>>;
  hostEnv?: EnvSource;
  projectEnvFile?: string | null;
}) => ({
  projectEnvFile,
  machineEnvFile: MACHINE,
  hostEnv,
  home: '/home/me',
  readEnvFile: (path: string) => files[path] ?? {},
  fileMode: async (path: string) => modes[path] ?? null,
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
});
