import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { gitEnv, it } from '#/test-support';
import { commitsAhead } from './commits-ahead.ts';

const run = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], {
    cwd,
    encoding: 'utf8',
    env: gitEnv({
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    }),
  });

describe('commitsAhead, in a real repo', () => {
  it('counts the commits of a branch that main lacks', async ({ tempDir }) => {
    const repo = join(tempDir, 'app');
    mkdirSync(repo);
    run(repo, ['init', '-q', '-b', 'main']);
    run(repo, ['commit', '-q', '--allow-empty', '-m', 'first']);
    run(repo, ['checkout', '-q', '-b', 'work']);
    run(repo, ['commit', '-q', '--allow-empty', '-m', 'one']);
    run(repo, ['commit', '-q', '--allow-empty', '-m', 'two']);

    expect(await commitsAhead({ git: createHostGit(repo), branch: 'work' })).toBe(2);
  });

  it('fails when the branch does not exist', async ({ tempDir }) => {
    const repo = join(tempDir, 'app');
    mkdirSync(repo);
    run(repo, ['init', '-q', '-b', 'main']);
    run(repo, ['commit', '-q', '--allow-empty', '-m', 'first']);

    await expect(commitsAhead({ git: createHostGit(repo), branch: 'gone' })).rejects.toThrow();
  });
});
