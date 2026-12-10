import { it } from '#/test-support';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { codex } from '#/agents';
import { writeBackLoginFiles } from './write-back-login.ts';

const jwt = (claims: object) =>
  [
    Buffer.from('{}').toString('base64url'),
    Buffer.from(JSON.stringify(claims)).toString('base64url'),
    's',
  ].join('.');

const expAt = (refreshedAt: string) => Date.parse(refreshedAt) / 1000;

const login = ({
  refreshedAt,
  account = 'acct-1',
  subject = 'user-1',
  mode = 'chatgpt',
  extra = {},
}: {
  refreshedAt: string;
  account?: string;
  subject?: string;
  mode?: string;
  extra?: object;
}) =>
  JSON.stringify({
    auth_mode: mode,
    tokens: {
      id_token: jwt({ sub: subject, email: 'me@example.com', exp: expAt(refreshedAt) }),
      access_token: jwt({ sub: subject, exp: expAt(refreshedAt) }),
      refresh_token: ['r', refreshedAt].join('_'),
      account_id: account,
    },
    last_refresh: refreshedAt,
    ...extra,
  });

const HOST = login({ refreshedAt: '2026-12-01T10:00:00Z' });
const NEWER = '2026-12-05T10:00:00Z';

const hostWith = async (dir: string) => {
  const home = join(dir, 'home');
  await mkdir(join(home, '.codex'), { recursive: true });
  await writeFile(join(home, '.codex', 'auth.json'), HOST);
  return home;
};

describe('writeBackLoginFiles for another login', () => {
  it('accepts the same login refreshed', async ({ tempDir: dir }) => {
    const home = await hostWith(dir);

    const written = await writeBackLoginFiles({
      home,
      files: codex.loginFiles,
      read: async () => login({ refreshedAt: NEWER }),
    });

    expect(written).toEqual(['ChatGPT plan login']);
  });

  const refused = [
    ['a different account_id', login({ refreshedAt: NEWER, account: 'acct-2' })],
    ['a different id_token subject', login({ refreshedAt: NEWER, subject: 'user-2' })],
    [
      'an added API key',
      login({ refreshedAt: NEWER, extra: { OPENAI_API_KEY: ['sk', 'a'.repeat(24)].join('-') } }),
    ],
    [
      'the host id_token and access_token kept, with a swapped refresh token',
      JSON.stringify({
        ...JSON.parse(HOST),
        tokens: { ...JSON.parse(HOST).tokens, refresh_token: 'garbage' },
        last_refresh: NEWER,
      }),
    ],
    ['a changed auth mode', login({ refreshedAt: NEWER, mode: 'apikey' })],
  ] as const;

  for (const [name, run] of refused) {
    it(`refuses ${name} and leaves the host file byte-identical`, async ({ tempDir: dir }) => {
      const home = await hostWith(dir);
      const before = await readFile(join(home, '.codex', 'auth.json'));

      await expect(
        writeBackLoginFiles({ home, files: codex.loginFiles, read: async () => run }),
      ).rejects.toThrow('is not the login on the host');

      expect((await readFile(join(home, '.codex', 'auth.json'))).equals(before)).toBe(true);
    });
  }
});
