import { isSandwrightBranch } from './is-sandwright-branch.ts';

describe('isSandwrightBranch', () => {
  it.each(['sandwright/fix-login-20261205-0930', 'sandwright/42-sort-the-list-20261205-0930'])(
    'accepts %s, a branch sandwright made',
    (branch) => {
      expect(isSandwrightBranch(branch)).toBe(true);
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
    expect(isSandwrightBranch(branch)).toBe(false);
  });
});
