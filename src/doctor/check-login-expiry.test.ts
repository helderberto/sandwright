import { codex } from '#/agents';
import { checkLogin } from './check-login.ts';

const KEY = ['sk', 'proj', 'a'.repeat(24)].join('-');
const MACHINE = '/home/me/.config/sandwright/env';
const AUTH = '/home/me/.codex/auth.json';
const NOW = new Date('2026-12-09T12:00:00Z');

const planLogin = (refreshedAt: string) =>
  JSON.stringify({
    tokens: { refresh_token: ['r', 'x'.repeat(12)].join('_') },
    last_refresh: refreshedAt,
  });

const input = ({
  texts,
  files = {},
}: {
  texts: Readonly<Record<string, string>>;
  files?: Readonly<Record<string, Record<string, string>>>;
}) => ({
  agent: codex,
  model: 'm',
  projectEnvFile: null,
  machineEnvFile: MACHINE,
  hostEnv: {},
  home: '/home/me',
  now: NOW,
  readEnvFile: (path: string) => files[path] ?? {},
  fileMode: async (path: string) => (path === AUTH || path === MACHINE ? 0o100600 : null),
  readText: async (path: string) => texts[path] ?? null,
});

describe('checkLogin with a plan login that may have expired', () => {
  it('warns when the plan login was last refreshed long ago, with the fix', async () => {
    const old = planLogin('2026-10-01T12:00:00Z');

    const result = await checkLogin(input({ texts: { [AUTH]: old } }));

    expect(result).toEqual({
      id: 'login',
      label: 'Agent login',
      status: 'warn',
      detail:
        'ChatGPT plan login from ~/.codex/auth.json, but it was last refreshed 69 days ago and has probably expired',
      fix: codex.loginFix('~/.config/sandwright/env'),
    });
    expect(JSON.stringify(result)).not.toContain('xxxx');
  });

  it('warns when the plan login file holds no usable login', async () => {
    const result = await checkLogin(input({ texts: { [AUTH]: '{}' } }));

    expect(result).toMatchObject({
      status: 'warn',
      detail: 'ChatGPT plan login from ~/.codex/auth.json, but it holds no usable login',
      fix: codex.loginFix('~/.config/sandwright/env'),
    });
  });

  it('does not warn about an old plan login when an API key logs in', async () => {
    const result = await checkLogin(
      input({
        texts: { [AUTH]: planLogin('2026-10-01T12:00:00Z') },
        files: { [MACHINE]: { OPENAI_API_KEY: KEY } },
      }),
    );

    expect(result.status).toBe('ok');
  });
});
