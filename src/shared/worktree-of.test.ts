import { legacyWorktreeOf, worktreeOf } from './worktree-of.ts';

describe('worktreeOf', () => {
  it('is where sandwright puts the branch, under the repo', () => {
    expect(worktreeOf({ repo: '/home/me/app', branch: 'sandwright/fix-login' })).toBe(
      '/home/me/app/.sandwright/worktrees/sandwright~fix-login',
    );
  });

  it('gives branches that differ only by a slash or a dash their own folder', () => {
    const folder = (branch: string) => worktreeOf({ repo: '/home/me/app', branch });

    expect(folder('feature/x')).not.toBe(folder('feature-x'));
  });
});

describe('legacyWorktreeOf', () => {
  it('is where older versions put the branch, under the repo', () => {
    expect(legacyWorktreeOf({ repo: '/home/me/app', branch: 'sandwright/fix-login' })).toBe(
      '/home/me/app/.sandcastle/worktrees/sandwright-fix-login',
    );
  });
});
