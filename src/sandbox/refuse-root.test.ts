import { refusalOf } from './refuse-root.ts';

const input = (path: string, holdsGit = false) => ({
  path,
  home: '/home/me',
  holdsGit: () => holdsGit,
});

describe('refusalOf', () => {
  it('accepts a toolchain folder', () => {
    expect(refusalOf(input('/opt/node/bin'))).toBeNull();
  });

  it('accepts a folder under the home', () => {
    expect(refusalOf(input('/home/me/.local/bin'))).toBeNull();
  });

  it('refuses the home', () => {
    expect(refusalOf(input('/home/me'))).toMatch(/home/);
  });

  it('refuses an ancestor of the home', () => {
    expect(refusalOf(input('/home'))).toMatch(/home/);
    expect(refusalOf(input('/'))).toMatch(/home/);
  });

  it('refuses a folder that holds a .git', () => {
    expect(refusalOf(input('/work/app', true))).toMatch(/\.git/);
  });

  it('refuses /mnt and /run/WSL, and what lies under them', () => {
    expect(refusalOf(input('/mnt'))).not.toBeNull();
    expect(refusalOf(input('/mnt/c/Users'))).not.toBeNull();
    expect(refusalOf(input('/run/WSL'))).not.toBeNull();
  });

  it('does not mistake a sibling prefix for /mnt', () => {
    expect(refusalOf(input('/mntx/bin'))).toBeNull();
  });
});
