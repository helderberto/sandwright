import { it } from '#/test-support';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { prepareHost } from './prepare-host.ts';

describe('prepareHost', () => {
  it('excludes .sandwright/worktrees/ in the repo, stages the Claude home with the guard hook and creates the logs dir', async ({
    tempDir: dir,
  }) => {
    const repo = join(dir, 'repo');
    const home = join(dir, 'home');
    await mkdir(repo);
    await mkdir(home);
    execFileSync('git', ['init', '-q', repo]);
    await writeFile(join(home, 'AGENTS.md'), 'agents');
    const setup = {
      home,
      repo,
      claudeHome: join(dir, 'stage'),
      logsDir: join(dir, 'logs'),
    };

    await prepareHost(setup);

    expect(await readFile(join(repo, '.git', 'info', 'exclude'), 'utf8')).toContain(
      '.sandwright/worktrees/',
    );
    expect(await readFile(join(setup.claudeHome, 'AGENTS.md'), 'utf8')).toBe('agents');
    expect(
      (
        await stat(join(setup.claudeHome, '.sandwright-guard', 'src', 'guards', 'hook.ts'))
      ).isFile(),
    ).toBe(true);
    expect((await stat(setup.logsDir)).isDirectory()).toBe(true);
  });

  it('lets two processes prepare at once, each with its own root and guard hook', async ({
    tempDir: dir,
  }) => {
    const repo = join(dir, 'repo');
    const home = join(dir, 'home');
    await mkdir(join(home, '.claude', 'rules'), { recursive: true });
    await writeFile(join(home, '.claude', 'rules', 'code.md'), 'rule');
    await mkdir(repo);
    execFileSync('git', ['init', '-q', repo]);
    const setups = ['a', 'b'].map((name) => ({
      home,
      repo,
      claudeHome: join(dir, name, 'claude-home'),
      logsDir: join(dir, 'logs'),
    }));

    await Promise.all(setups.map(prepareHost));

    for (const setup of setups) {
      expect(await readFile(join(setup.claudeHome, '.claude', 'rules', 'code.md'), 'utf8')).toBe(
        'rule',
      );
      expect(
        (
          await stat(join(setup.claudeHome, '.sandwright-guard', 'src', 'guards', 'hook.ts'))
        ).isFile(),
      ).toBe(true);
    }
  });
});
