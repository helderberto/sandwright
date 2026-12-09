import { it } from '#/test-support';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { prepareHost } from './prepare-host.ts';
import { loginHomeOf } from './stage-login-files.ts';

describe('prepareHost', () => {
  it('excludes .sandcastle/ in the repo, stages the Claude home with the guard hook and creates the logs dir', async ({
    tempDir: dir,
  }) => {
    const repo = join(dir, 'repo');
    const home = join(dir, 'home');
    await mkdir(repo);
    await mkdir(home);
    execFileSync('git', ['init', '-q', repo]);
    await writeFile(join(home, 'AGENTS.md'), 'agents');
    await mkdir(join(home, '.codex'));
    await writeFile(join(home, '.codex', 'auth.json'), 'login');
    const setup = {
      home,
      repo,
      claudeHome: join(dir, 'stage'),
      logsDir: join(dir, 'logs'),
      loginFiles: [{ path: '.codex/auth.json', name: 'plan' }],
    };

    await prepareHost(setup);

    expect(await readFile(join(repo, '.git', 'info', 'exclude'), 'utf8')).toContain('.sandcastle/');
    expect(await readFile(join(setup.claudeHome, 'AGENTS.md'), 'utf8')).toBe('agents');
    expect(
      (
        await stat(join(setup.claudeHome, '.sandwright-guard', 'src', 'guards', 'hook.ts'))
      ).isFile(),
    ).toBe(true);
    expect(await readFile(join(loginHomeOf(setup.claudeHome), '.codex', 'auth.json'), 'utf8')).toBe(
      'login',
    );
    expect((await stat(setup.logsDir)).isDirectory()).toBe(true);
  });
});
