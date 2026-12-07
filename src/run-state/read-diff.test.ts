import { fakeExec } from '#/test-support';
import { readDiff } from './read-diff.ts';

const run = {
  branch: 'sandwright/fix-login-s1',
  base: { branch: 'main', sha: 'abc123' },
};

const NUMSTAT =
  'diff --no-color --no-ext-diff --no-textconv --no-renames --numstat -z abc123...refs/heads/sandwright/fix-login-s1 --';
const REMOTE = 'remote get-url origin';
const PUSHED = 'rev-parse --verify -q refs/remotes/origin/sandwright/fix-login-s1';

describe('readDiff', () => {
  it('counts the lines added and removed in each file, and in all', async () => {
    const git = fakeExec({ [NUMSTAT]: '12\t3\tsrc/login.ts\x001\t0\tREADME.md\x00' });

    expect(await readDiff({ git, run })).toEqual({
      files: [
        { path: 'src/login.ts', added: 12, removed: 3 },
        { path: 'README.md', added: 1, removed: 0 },
      ],
      added: 13,
      removed: 3,
      compareUrl: null,
    });
  });

  it('counts a binary file with no lines, and keeps an odd path whole', async () => {
    const git = fakeExec({ [NUMSTAT]: '-\t-\tlogo.png\x002\t1\ta\tb "c".ts\x00' });

    expect((await readDiff({ git, run }))?.files).toEqual([
      { path: 'logo.png', added: 0, removed: 0 },
      { path: 'a\tb "c".ts', added: 2, removed: 1 },
    ]);
  });

  it('links GitHub compare view once the branch is pushed', async () => {
    const git = fakeExec({
      [NUMSTAT]: '1\t0\ta.ts\x00',
      [REMOTE]: 'git@github.com:acme/app.git\n',
      [PUSHED]: 'def456\n',
    });

    expect((await readDiff({ git, run }))?.compareUrl).toBe(
      'https://github.com/acme/app/compare/main...sandwright/fix-login-s1',
    );
  });

  it('has no link before the branch is pushed', async () => {
    const git = fakeExec({ [NUMSTAT]: '1\t0\ta.ts\x00', [REMOTE]: 'git@github.com:acme/app.git' });

    expect((await readDiff({ git, run }))?.compareUrl).toBeNull();
  });

  it('has no link for a remote elsewhere', async () => {
    const git = fakeExec({
      [NUMSTAT]: '1\t0\ta.ts\x00',
      [REMOTE]: 'git@gitlab.com:acme/app.git',
      [PUSHED]: 'def456\n',
    });

    expect((await readDiff({ git, run }))?.compareUrl).toBeNull();
  });

  it('is null for a run recorded without its base', async () => {
    expect(await readDiff({ git: fakeExec({}), run: { ...run, base: null } })).toBeNull();
  });

  it('is null when git fails, as when the branch is gone', async () => {
    expect(await readDiff({ git: fakeExec({}), run })).toBeNull();
  });

  it('never passes a base that is not a commit id to git', async () => {
    const git = fakeExec({});

    await readDiff({ git, run: { ...run, base: { branch: 'main', sha: '--output=x' } } });

    expect(git).not.toHaveBeenCalled();
  });
});
