import { it } from '#/test-support';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loginHomeOf, presentLoginFiles, stageLoginFiles } from './stage-login-files.ts';

const AUTH = { path: '.codex/auth.json', name: 'ChatGPT plan login' };
const CONFIG = { path: '.codex/other.json', name: 'other' };

const homeWithAuth = async (dir: string) => {
  const home = join(dir, 'home');
  await mkdir(join(home, '.codex'), { recursive: true });
  await writeFile(join(home, '.codex', 'auth.json'), '{"tokens":{}}');
  await writeFile(join(home, '.codex', 'config.toml'), 'model = "x"');
  return home;
};

describe('presentLoginFiles', () => {
  it('lists the login files the home has', async ({ tempDir: dir }) => {
    const home = await homeWithAuth(dir);

    expect(await presentLoginFiles({ home, files: [AUTH, CONFIG] })).toEqual([AUTH]);
  });
});

describe('loginHomeOf', () => {
  it('is one folder per run, beside the Claude home', () => {
    expect(loginHomeOf({ claudeHome: '/c/claude-home', branch: 'sandwright/r-s1' })).toBe(
      '/c/claude-home-login-sandwright-r-s1',
    );
  });
});

describe('stageLoginFiles', () => {
  it('copies only the login files, readable by their owner alone', async ({ tempDir: dir }) => {
    const home = await homeWithAuth(dir);
    const target = loginHomeOf({ claudeHome: join(dir, 'stage'), branch: 'sandwright/r-s1' });

    await stageLoginFiles({ home, files: [AUTH], target });

    expect(await readFile(join(target, '.codex', 'auth.json'), 'utf8')).toBe('{"tokens":{}}');
    expect(((await stat(join(target, '.codex', 'auth.json'))).mode & 0o777).toString(8)).toBe(
      '600',
    );
    await expect(stat(join(target, '.codex', 'config.toml'))).rejects.toThrow();
  });

  it('leaves an empty folder when the home has none, and drops a stale login', async ({
    tempDir: dir,
  }) => {
    const home = await homeWithAuth(dir);
    const target = loginHomeOf({ claudeHome: join(dir, 'stage'), branch: 'sandwright/r-s1' });
    await stageLoginFiles({ home, files: [AUTH], target });

    await stageLoginFiles({ home, files: [CONFIG], target });

    expect((await stat(target)).isDirectory()).toBe(true);
    await expect(stat(join(target, '.codex', 'auth.json'))).rejects.toThrow();
  });
});
