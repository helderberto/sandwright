import { pageClass } from './page-class';

describe('pageClass', () => {
  it('is the full-width frame the runs page and its skeleton share', () => {
    expect(pageClass()).toContain('max-w-[120rem]');
    expect(pageClass()).not.toContain('invisible');
  });
});
