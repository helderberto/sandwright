import { gitMounts } from './git-mounts.ts';

const mounts = (branch: string) =>
  gitMounts({
    worktree: '/r/.sandcastle/worktrees/b',
    commonDir: '/r/.git',
    gitDir: '/r/.git/worktrees/b',
    branch,
  });

describe('gitMounts', () => {
  it('shows the whole git folder read-only', () => {
    expect(mounts('sandwright/b').readOnly).toEqual(['/r/.git']);
  });

  it('lets git write only objects and its own worktree folder as folders', () => {
    expect(mounts('sandwright/b').writable).toEqual(['/r/.git/objects', '/r/.git/worktrees/b']);
  });

  it("lets git write the branch's own ref and reflog, and never a sibling's", () => {
    expect(mounts('sandwright/b').writableFiles).toEqual([
      '/r/.git/refs/heads/sandwright/b',
      '/r/.git/logs/refs/heads/sandwright/b',
    ]);
  });

  it('keeps the other branches out of reach, so main stays put', () => {
    const { writable, writableFiles } = mounts('fix');

    expect(writable).not.toContain('/r/.git/refs/heads');
    expect(writableFiles).toEqual(['/r/.git/refs/heads/fix', '/r/.git/logs/refs/heads/fix']);
  });

  it('protects the .git pointer and the worktree folder control files', () => {
    expect(mounts('sandwright/b').protectedPaths).toEqual([
      '/r/.sandcastle/worktrees/b/.git',
      '/r/.git/worktrees/b/HEAD',
      '/r/.git/worktrees/b/commondir',
      '/r/.git/worktrees/b/gitdir',
      '/r/.git/worktrees/b/config.worktree',
    ]);
  });
});
