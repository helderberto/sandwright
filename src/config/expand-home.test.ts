import { expandHome } from './expand-home.ts';

describe('expandHome', () => {
  it('replaces a leading ~ with the home folder', () => {
    expect(expandHome({ path: '~/workspace/skills', home: '/Users/me' })).toBe(
      '/Users/me/workspace/skills',
    );
  });

  it('expands a bare ~', () => {
    expect(expandHome({ path: '~', home: '/Users/me' })).toBe('/Users/me');
  });

  it('leaves other paths alone', () => {
    expect(expandHome({ path: '/opt/skills', home: '/Users/me' })).toBe('/opt/skills');
    expect(expandHome({ path: '~other/skills', home: '/Users/me' })).toBe('~other/skills');
  });
});
