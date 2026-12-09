import { writeArgs } from './write-args.ts';

describe('writeArgs', () => {
  it('binds the worktree and each writable path', () => {
    expect(
      writeArgs({ worktree: '/w/a', writable: ['/r/.git/objects'], protectedPaths: [] }),
    ).toEqual(['--bind', '/w/a', '/w/a', '--bind', '/r/.git/objects', '/r/.git/objects']);
  });

  it('binds a protected path read-only after anchoring its parents', () => {
    expect(
      writeArgs({
        worktree: '/w/a',
        writable: ['/r/.git/worktrees/a'],
        protectedPaths: ['/r/.git/worktrees/a/sub/HEAD'],
      }),
    ).toEqual([
      '--bind',
      '/w/a',
      '/w/a',
      '--bind',
      '/r/.git/worktrees/a',
      '/r/.git/worktrees/a',
      '--bind',
      '/r/.git/worktrees/a/sub',
      '/r/.git/worktrees/a/sub',
      '--ro-bind',
      '/r/.git/worktrees/a/sub/HEAD',
      '/r/.git/worktrees/a/sub/HEAD',
    ]);
  });

  it('adds no anchor for a protected path directly in a writable root', () => {
    expect(writeArgs({ worktree: '/w/a', writable: [], protectedPaths: ['/w/a/.git'] })).toEqual([
      '--bind',
      '/w/a',
      '/w/a',
      '--ro-bind',
      '/w/a/.git',
      '/w/a/.git',
    ]);
  });

  it('anchors a shared parent once', () => {
    const args = writeArgs({
      worktree: '/w/a',
      writable: [],
      protectedPaths: ['/w/a/d/x', '/w/a/d/y'],
    });

    expect(args.filter((arg) => arg === '/w/a/d')).toHaveLength(2);
  });

  it('rejects a protected path that lies in no writable root', () => {
    expect(() =>
      writeArgs({ worktree: '/w/a', writable: [], protectedPaths: ['/elsewhere/x'] }),
    ).toThrow(/elsewhere/);
  });
});
