import { it } from '#/test-support';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { excludeSandcastleDir } from './exclude-sandcastle-dir.ts';

describe('excludeSandcastleDir', () => {
  const initRepo = async (dir: string) => {
    const repo = join(dir, 'repo');
    await mkdir(repo);
    execFileSync('git', ['init', '-q', repo]);
    return repo;
  };

  it("adds .sandcastle/ to the repo's local exclude file once", async ({ tempDir: dir }) => {
    const repo = await initRepo(dir);

    await excludeSandcastleDir(repo);
    await excludeSandcastleDir(repo);

    const exclude = await readFile(join(repo, '.git', 'info', 'exclude'), 'utf8');
    expect(exclude.match(/^\.sandcastle\/$/gm)).toHaveLength(1);
  });
});
