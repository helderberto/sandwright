import { displayPath } from './display-path.ts';

describe('displayPath', () => {
  it('shortens paths under home', () => {
    expect(displayPath({ path: '/home/me/.config/x', home: '/home/me' })).toBe('~/.config/x');
    expect(displayPath({ path: '/home/me', home: '/home/me' })).toBe('~');
  });

  it('leaves other paths, and look-alike prefixes, as they are', () => {
    expect(displayPath({ path: '/srv/app', home: '/home/me' })).toBe('/srv/app');
    expect(displayPath({ path: '/home/meg/app', home: '/home/me' })).toBe('/home/meg/app');
  });
});
