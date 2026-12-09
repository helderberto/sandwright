import { DEFAULT_BRANCH_PREFIX } from './constants.ts';
import { isBranchPrefix, isSandwrightBranch } from './is-sandwright-branch.ts';

const made = (branch: string, prefix = DEFAULT_BRANCH_PREFIX) =>
  isSandwrightBranch({ branch, prefix });

describe('isSandwrightBranch', () => {
  it.each(['sandwright/fix-login-20261205-0930', 'sandwright/42-sort-the-list-20261205-0930'])(
    'accepts %s, a branch sandwright made',
    (branch) => {
      expect(made(branch)).toBe(true);
    },
  );

  it.each([
    ['the default branch', 'main'],
    ['a branch elsewhere', 'feature/sandwright/x'],
    ['the bare prefix', 'sandwright/'],
    ['the prefix without a slash', 'sandwright'],
    ['a full ref', 'refs/heads/sandwright/x'],
    ['an option', '-D'],
    ['a climb out', 'sandwright/../main'],
    ['two dots', 'sandwright/a..b'],
    ['an empty part', 'sandwright//a'],
    ['a trailing slash', 'sandwright/a/'],
    ['a lock file', 'sandwright/a.lock'],
    ['a hidden part', 'sandwright/.a'],
    ['a space', 'sandwright/a b'],
    ['a reflog expression', 'sandwright/a@{1}'],
  ])('refuses %s: %s', (_, branch) => {
    expect(made(branch)).toBe(false);
  });

  it('follows the prefix it is given', () => {
    expect(made('ai/fix-1', 'ai/')).toBe(true);
    expect(made('sandwright/fix-1', 'ai/')).toBe(false);
  });
});

describe('isBranchPrefix', () => {
  it.each(['sandwright/', 'ai/', 'bot/ci/'])('accepts %s', (prefix) => {
    expect(isBranchPrefix(prefix)).toBe(true);
  });

  it.each(['', '/', 'ai', 'a b/', '../', 'a//', '.a/', '-x/', 'a..b/'])(
    'refuses "%s"',
    (prefix) => {
      expect(isBranchPrefix(prefix)).toBe(false);
    },
  );
});
