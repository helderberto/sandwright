import { addTarget } from './add-target.ts';

describe('addTarget', () => {
  it('clones a GitHub URL into a folder named after the repo', () => {
    expect(addTarget({ target: 'https://github.com/acme/shop.git', cwd: '/work' })).toEqual({
      kind: 'clone',
      url: 'https://github.com/acme/shop.git',
      repo: '/work/shop',
    });
  });

  it('clones an ssh remote too', () => {
    expect(addTarget({ target: 'git@github.com:acme/shop.git', cwd: '/work' })).toMatchObject({
      kind: 'clone',
      repo: '/work/shop',
    });
  });

  it('takes a path as the repo, resolved from the folder it runs in', () => {
    expect(addTarget({ target: '../shop', cwd: '/work/site' })).toEqual({
      kind: 'path',
      repo: '/work/shop',
    });
  });

  it('reads a leading ~ as home, as typed in the page where no shell expands it', () => {
    expect(addTarget({ target: '~/work/shop', cwd: '/elsewhere', home: '/home/me' })).toEqual({
      kind: 'path',
      repo: '/home/me/work/shop',
    });
  });
});
