import { it } from '#/test-support';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { excludeWorktreesDir } from './exclude-worktrees-dir.ts';

describe('excludeWorktreesDir', () => {
  const initRepo = async (dir: string) => {
    const repo = join(dir, 'repo');
    await mkdir(repo);
    execFileSync('git', ['init', '-q', repo]);
    return repo;
  };

  it("adds .sandwright/worktrees/ to the repo's local exclude file once", async ({
    tempDir: dir,
  }) => {
    const repo = await initRepo(dir);

    await excludeWorktreesDir(repo);
    await excludeWorktreesDir(repo);

    const exclude = await readFile(join(repo, '.git', 'info', 'exclude'), 'utf8');
    expect(exclude.match(/^\.sandwright\/worktrees\/$/gm)).toHaveLength(1);
  });

  it('leaves .sandwright/config.json visible to git', async ({ tempDir: dir }) => {
    const repo = await initRepo(dir);
    await mkdir(join(repo, '.sandwright'));
    await writeFile(join(repo, '.sandwright', 'config.json'), '{}');
    await excludeWorktreesDir(repo);

    const ignored = (path: string) =>
      spawnSync('git', ['-C', repo, 'check-ignore', '-q', path]).status === 0;

    expect(ignored('.sandwright/worktrees/sandwright-a/file.ts')).toBe(true);
    expect(ignored('.sandwright/config.json')).toBe(false);
  });
});
