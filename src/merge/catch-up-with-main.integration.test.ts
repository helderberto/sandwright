import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import { catchUpWithMain } from './catch-up-with-main.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: { ...process.env, ...AUTHOR } });

const commit = ({ repo, file }: { repo: string; file: string }) => {
  writeFileSync(join(repo, file), `${file}\n`);
  git(repo, ['add', '.']);
  git(repo, ['commit', '-q', '-m', file]);
};

const sessionIn = (cwd: string) => ({
  exec: async (command: string) => {
    const result = spawnSync('sh', ['-c', command], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, ...AUTHOR },
    });
    return { exitCode: result.status ?? 1, output: `${result.stdout}${result.stderr}` };
  },
});

// main gains a theme after the run's branch was cut from it.
const behindMain = (tempDir: string) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  commit({ repo, file: 'README.md' });
  git(repo, ['checkout', '-q', '-b', 'run']);
  commit({ repo, file: 'codex.txt' });
  git(repo, ['checkout', '-q', 'main']);
  commit({ repo, file: 'theme.txt' });
  git(repo, ['checkout', '-q', 'run']);
  return repo;
};

describe('catchUpWithMain', () => {
  it('brings a branch behind main up to date, so its diff is against current main', async ({
    tempDir,
  }) => {
    const repo = behindMain(tempDir);

    await catchUpWithMain({ session: sessionIn(repo), run: { base: 'main', checks: ['true'] } });

    expect(git(repo, ['rev-list', '--count', 'HEAD..main'])).toBe('0\n');
    expect(git(repo, ['merge-base', 'HEAD', 'main'])).toBe(git(repo, ['rev-parse', 'main']));
    const base = git(repo, ['merge-base', 'HEAD', 'main']).trim();
    expect(git(repo, ['diff', '--name-only', base, 'HEAD'])).toBe('codex.txt\n');
  });

  it('leaves the branch behind when a check fails once main is in', async ({ tempDir }) => {
    const repo = behindMain(tempDir);
    const head = git(repo, ['rev-parse', 'HEAD']);

    await catchUpWithMain({ session: sessionIn(repo), run: { base: 'main', checks: ['false'] } });

    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head);
  });
});
