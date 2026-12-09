import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { gitEnv, it } from '#/test-support';
import { mergeIntoHead } from './merge-into-head.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const BRANCH = 'sandwright/readme-20261206-0930';

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

const commitFile = ({ repo, text }: { repo: string; text: string }) => {
  writeFileSync(join(repo, 'README.md'), text);
  git(repo, ['commit', '-q', '-am', text]);
};

// A repo on main with a run's branch that rewrote the README.
const repoWithRun = (tempDir: string) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  writeFileSync(join(repo, 'README.md'), 'start\n');
  git(repo, ['add', '.']);
  git(repo, ['commit', '-q', '-m', 'start']);
  git(repo, ['checkout', '-q', '-b', BRANCH]);
  commitFile({ repo, text: 'from the agent\n' });
  git(repo, ['checkout', '-q', 'main']);
  return repo;
};

describe('mergeIntoHead', () => {
  beforeEach(() => {
    for (const [key, value] of Object.entries(AUTHOR)) {
      vi.stubEnv(key, value);
    }
  });

  it("merges a run's branch into the checked-out branch", async ({ tempDir }) => {
    const repo = repoWithRun(tempDir);

    await expect(
      mergeIntoHead({
        git: createHostGit(repo),
        run: { branch: BRANCH, secrets: [], prefixes: ['sandwright/'] },
      }),
    ).resolves.toBe('merged into main');
    expect(git(repo, ['log', '-1', '--format=%s'])).toBe(`Merge ${BRANCH} (sandwright)\n`);
    expect(git(repo, ['show', 'HEAD:README.md'])).toBe('from the agent\n');
  });

  it('aborts a conflicting merge, leaving the repo clean and on its commit', async ({
    tempDir,
  }) => {
    const repo = repoWithRun(tempDir);
    commitFile({ repo, text: 'changed on main\n' });
    const before = git(repo, ['rev-parse', 'HEAD']);

    await expect(
      mergeIntoHead({
        git: createHostGit(repo),
        run: { branch: BRANCH, secrets: [], prefixes: ['sandwright/'] },
      }),
    ).rejects.toThrow("it doesn't merge cleanly into main");
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(before);
    expect(git(repo, ['status', '--porcelain'])).toBe('');
  });
});
