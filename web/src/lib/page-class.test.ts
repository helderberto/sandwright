import { pageClass } from './page-class';

describe('pageClass', () => {
  it('hides the page, keeping its place, only while loading', () => {
    expect(pageClass(true)).toContain('invisible');
    expect(pageClass(false)).not.toContain('invisible');
  });
});
