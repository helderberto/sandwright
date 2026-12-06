import { fakeExec } from '#/test-support';
import { readWork } from './read-work.ts';

const run = {
  branch: 'sandwright/fix-login-s1',
  base: { branch: 'main', sha: 'abc123' },
};

const LOG = 'log --no-color --reverse --format=%h %s abc123..refs/heads/sandwright/fix-login-s1 --';
const DIFF =
  'diff --no-color --no-ext-diff --no-textconv --numstat abc123...refs/heads/sandwright/fix-login-s1 --';

describe('readWork', () => {
  it('summarizes the branch against the commit the run started from', async () => {
    const git = fakeExec({ [LOG]: 'aaa111 feat: one\nbbb222 fix: two\n', [DIFF]: '4\t1\ta.ts\n' });

    expect(await readWork({ git, run })).toEqual({
      baseBranch: 'main',
      commits: [
        { sha: 'aaa111', subject: 'feat: one' },
        { sha: 'bbb222', subject: 'fix: two' },
      ],
      files: 1,
      added: 4,
      removed: 1,
    });
  });

  it('is null for a run recorded without its base', async () => {
    expect(await readWork({ git: fakeExec({}), run: { ...run, base: null } })).toBeNull();
  });

  it('is null when git fails, as when the branch is gone', async () => {
    expect(await readWork({ git: fakeExec({}), run })).toBeNull();
  });

  it('never passes a base that is not a commit id to git', async () => {
    const git = fakeExec({});

    await readWork({ git, run: { ...run, base: { branch: 'main', sha: '--output=x' } } });

    expect(git).not.toHaveBeenCalled();
  });
});
