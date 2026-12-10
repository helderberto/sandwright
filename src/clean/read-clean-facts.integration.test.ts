import { gitEnv, it } from '#/test-support';
import { execFileSync } from 'node:child_process';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { readCleanFacts } from './read-clean-facts.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

const newRepo = (dir: string) => {
  mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q', '-b', 'main']);
  git(dir, ['commit', '-q', '--allow-empty', '-m', 'first']);
  writeFileSync(join(dir, '.git', 'info', 'exclude'), '.sandcastle/\n.sandwright/worktrees/\n');
  return dir;
};

const facts = (repo: string, branches = false) =>
  readCleanFacts({ repo, git: createHostGit(repo), branches, prefixes: ['sandwright/'] });

describe('readCleanFacts', () => {
  it('finds nothing in a repo no run has used', async ({ tempDir }) => {
    const repo = newRepo(join(tempDir, 'app'));

    await expect(facts(repo)).resolves.toEqual({
      worktrees: [],
      checkedOutElsewhere: ['main'],
      currentBranch: 'main',
      branches: null,
    });
  });

  it('reads each worktree folder: branch, changes, lock, and whether git knows it', async ({
    tempDir,
  }) => {
    const repo = newRepo(join(tempDir, 'app'));
    git(repo, [
      'worktree',
      'add',
      '-q',
      '-b',
      'sandwright/a',
      '.sandcastle/worktrees/sandwright-a',
    ]);
    git(repo, [
      'worktree',
      'add',
      '-q',
      '-b',
      'sandwright/b',
      '.sandcastle/worktrees/sandwright-b',
    ]);
    writeFileSync(join(repo, '.sandcastle/worktrees/sandwright-b/one.txt'), '1');
    writeFileSync(join(repo, '.sandcastle/worktrees/sandwright-b/two.txt'), '2');
    git(repo, ['worktree', 'lock', '.sandcastle/worktrees/sandwright-b']);
    mkdirSync(join(repo, '.sandcastle/worktrees/stray'));
    git(repo, ['worktree', 'add', '-q', '-b', 'mine', join(tempDir, 'mine')]);

    const found = await facts(repo);

    expect(
      found.worktrees.map(({ name, branch, registered, exists, locked, dirtyFiles }) => ({
        name,
        branch,
        registered,
        exists,
        locked,
        dirtyFiles,
      })),
    ).toEqual([
      {
        name: 'sandwright-a',
        branch: 'sandwright/a',
        registered: true,
        exists: true,
        locked: false,
        dirtyFiles: 0,
      },
      {
        name: 'sandwright-b',
        branch: 'sandwright/b',
        registered: true,
        exists: true,
        locked: true,
        dirtyFiles: 2,
      },
      {
        name: 'stray',
        branch: null,
        registered: false,
        exists: true,
        locked: false,
        dirtyFiles: 0,
      },
    ]);
    expect(found.checkedOutElsewhere).toEqual(['main', 'mine']);
  });

  it('reads worktrees under .sandwright/worktrees and the older .sandcastle/worktrees together', async ({
    tempDir,
  }) => {
    const repo = newRepo(join(tempDir, 'app'));
    git(repo, [
      'worktree',
      'add',
      '-q',
      '-b',
      'sandwright/new',
      '.sandwright/worktrees/sandwright-new',
    ]);
    git(repo, [
      'worktree',
      'add',
      '-q',
      '-b',
      'sandwright/old',
      '.sandcastle/worktrees/sandwright-old',
    ]);
    mkdirSync(join(repo, '.sandwright/worktrees/stray'));

    const found = await facts(repo);

    expect(
      found.worktrees.map(({ name, branch, registered }) => [name, branch, registered]),
    ).toEqual([
      ['sandwright-new', 'sandwright/new', true],
      ['stray', null, false],
      ['sandwright-old', 'sandwright/old', true],
    ]);
    expect(found.checkedOutElsewhere).toEqual(['main']);
    expect(found.worktrees.find(({ name }) => name === 'sandwright-old')?.path).toBe(
      join(realpathSync(repo), '.sandcastle/worktrees/sandwright-old'),
    );
  });

  it('lists a worktree whose folder is gone', async ({ tempDir }) => {
    const repo = newRepo(join(tempDir, 'app'));
    git(repo, [
      'worktree',
      'add',
      '-q',
      '-b',
      'sandwright/a',
      '.sandcastle/worktrees/sandwright-a',
    ]);
    execFileSync('rm', ['-rf', join(repo, '.sandcastle/worktrees/sandwright-a')]);

    const [gone] = (await facts(repo)).worktrees;

    expect(gone).toMatchObject({ name: 'sandwright-a', registered: true, exists: false });
  });

  it('reads sandwright branches against main: commits ahead, merged into HEAD', async ({
    tempDir,
  }) => {
    const repo = newRepo(join(tempDir, 'app'));
    git(repo, ['branch', 'sandwright/merged']);
    git(repo, ['switch', '-q', '-c', 'sandwright/ahead']);
    git(repo, ['commit', '-q', '--allow-empty', '-m', 'one']);
    git(repo, ['commit', '-q', '--allow-empty', '-m', 'two']);
    git(repo, ['switch', '-q', 'main']);
    git(repo, ['branch', 'other']);

    await expect(facts(repo, true).then(({ branches }) => branches)).resolves.toEqual({
      defaultBranch: 'main',
      branches: [
        { name: 'sandwright/ahead', ahead: 2, mergedIntoHead: false },
        { name: 'sandwright/merged', ahead: 0, mergedIntoHead: true },
      ],
    });
  });

  it("uses origin's default branch when there is one", async ({ tempDir }) => {
    const origin = newRepo(join(tempDir, 'origin'));
    git(tempDir, ['clone', '-q', origin, 'app']);

    const found = await facts(join(tempDir, 'app'), true);

    expect(found.branches?.defaultBranch).toBe('origin/main');
  });

  it('fails without a default branch to compare against', async ({ tempDir }) => {
    const repo = join(tempDir, 'app');
    mkdirSync(repo);
    git(repo, ['init', '-q', '-b', 'trunk']);
    git(repo, ['commit', '-q', '--allow-empty', '-m', 'first']);

    await expect(facts(repo, true)).rejects.toThrow(
      "Couldn't find the default branch: no origin/HEAD, main or master",
    );
  });

  it('reads a detached HEAD as no current branch', async ({ tempDir }) => {
    const repo = newRepo(join(tempDir, 'app'));
    git(repo, ['switch', '-q', '--detach']);

    await expect(facts(repo).then(({ currentBranch }) => currentBranch)).resolves.toBeNull();
  });
});
