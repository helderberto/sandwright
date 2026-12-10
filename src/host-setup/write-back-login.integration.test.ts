import { it } from '#/test-support';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { codex, type LoginFile } from '#/agents';
import { writeBackLoginFiles } from './write-back-login.ts';

const AUTH: readonly LoginFile[] = codex.loginFiles;
const PLAIN = { path: '.codex/plain.json', name: 'plain' };

const jwt = (claims: object) =>
  [
    Buffer.from('{}').toString('base64url'),
    Buffer.from(JSON.stringify(claims)).toString('base64url'),
    's',
  ].join('.');

const tokenAt = (refreshedAt: string) =>
  jwt({ sub: 'u1', email: 'me@example.com', exp: Date.parse(refreshedAt) / 1000 });

const login = ({ refreshedAt, refresh }: { refreshedAt: string; refresh: string }) =>
  JSON.stringify({
    auth_mode: 'chatgpt',
    tokens: {
      id_token: tokenAt(refreshedAt),
      access_token: tokenAt(refreshedAt),
      refresh_token: [refresh, 'x'.repeat(12)].join('_'),
      account_id: 'acct-1',
    },
    last_refresh: refreshedAt,
  });

const OLD = login({ refreshedAt: '2026-12-01T10:00:00Z', refresh: 'old' });
const NEW = login({ refreshedAt: '2026-12-05T10:00:00Z', refresh: 'new' });
const NEWER = login({ refreshedAt: '2026-12-06T10:00:00Z', refresh: 'newer' });

const hostWith = async (dir: string, content: string) => {
  const home = join(dir, 'home');
  await mkdir(join(home, '.codex'), { recursive: true });
  await writeFile(join(home, '.codex', 'auth.json'), content, { mode: 0o644 });
  return home;
};

const hostAuth = (home: string) => readFile(join(home, '.codex', 'auth.json'), 'utf8');

describe('writeBackLoginFiles', () => {
  it('writes a token the run refreshed over the host, keeping mode 600 and leaving no temp file', async ({
    tempDir: dir,
  }) => {
    const home = await hostWith(dir, OLD);

    const written = await writeBackLoginFiles({
      home,
      files: AUTH,
      read: async () => NEW,
    });

    expect(written).toEqual(['ChatGPT plan login']);
    expect(await hostAuth(home)).toBe(NEW);
    expect(((await stat(join(home, '.codex', 'auth.json'))).mode & 0o777).toString(8)).toBe('600');
    expect(await readdir(join(home, '.codex'))).toEqual(['auth.json']);
  });

  it('leaves the host alone when the run left the login as it was', async ({ tempDir: dir }) => {
    const home = await hostWith(dir, OLD);

    expect(await writeBackLoginFiles({ home, files: AUTH, read: async () => OLD })).toEqual([]);
    expect(await hostAuth(home)).toBe(OLD);
  });

  it('never writes an older token over a newer one', async ({ tempDir: dir }) => {
    const home = await hostWith(dir, NEWER);

    expect(await writeBackLoginFiles({ home, files: AUTH, read: async () => NEW })).toEqual([]);
    expect(await hostAuth(home)).toBe(NEWER);
  });

  it('refuses a file that is no valid login, and a file the run lost', async ({ tempDir: dir }) => {
    const home = await hostWith(dir, OLD);

    expect(await writeBackLoginFiles({ home, files: AUTH, read: async () => '{"x":1}' })).toEqual(
      [],
    );
    expect(await writeBackLoginFiles({ home, files: AUTH, read: async () => null })).toEqual([]);
    expect(await hostAuth(home)).toBe(OLD);
  });

  it('refuses a login stamped in the future or absurdly large, which would block real refreshes', async ({
    tempDir: dir,
  }) => {
    const home = await hostWith(dir, OLD);
    const future = login({ refreshedAt: '2999-01-01T00:00:00Z', refresh: 'future' });
    const huge = JSON.stringify({
      tokens: { refresh_token: 'r'.repeat(2_000_000) },
      last_refresh: '2026-12-05T10:00:00Z',
    });

    expect(await writeBackLoginFiles({ home, files: AUTH, read: async () => future })).toEqual([]);
    expect(await writeBackLoginFiles({ home, files: AUTH, read: async () => huge })).toEqual([]);
    expect(await hostAuth(home)).toBe(OLD);
  });

  it('throws, leaving a host login that is no login, as it was', async ({ tempDir: dir }) => {
    const home = await hostWith(dir, 'garbage');

    await expect(writeBackLoginFiles({ home, files: AUTH, read: async () => NEW })).rejects.toThrow(
      'is not the login on the host',
    );

    expect(await hostAuth(home)).toBe('garbage');
  });

  it('skips files that did not opt in', async ({ tempDir: dir }) => {
    const home = await hostWith(dir, OLD);
    await writeFile(join(home, '.codex', 'plain.json'), 'a');

    expect(await writeBackLoginFiles({ home, files: [PLAIN], read: async () => 'b' })).toEqual([]);
    expect(await readFile(join(home, '.codex', 'plain.json'), 'utf8')).toBe('a');
  });

  it('keeps the newest of runs that finish together, whatever their order', async ({
    tempDir: dir,
  }) => {
    const home = await hostWith(dir, OLD);
    const contents = [NEW, NEWER, login({ refreshedAt: '2026-12-02T10:00:00Z', refresh: 'mid' })];

    await Promise.all(
      contents.map((content) =>
        writeBackLoginFiles({ home, files: AUTH, read: async () => content }),
      ),
    );

    expect(await hostAuth(home)).toBe(NEWER);
    expect(await readdir(join(home, '.codex'))).toEqual(['auth.json']);
  });
});
