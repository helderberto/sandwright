import { slugify, uniqueSlugs } from './slug.ts';

describe('slugify', () => {
  it('matches the GitHub anchor for a heading', () => {
    expect(slugify("Where it's `shown`: Phone & LAN")).toBe('where-its-shown-phone--lan');
  });

  it('keeps link text and drops the target', () => {
    expect(slugify('The [morning report](./x.md)')).toBe('the-morning-report');
  });
});

describe('uniqueSlugs', () => {
  it('numbers repeated headings', () => {
    expect(uniqueSlugs(['Limits', 'Other', 'Limits', 'Limits'])).toEqual([
      'limits',
      'other',
      'limits-1',
      'limits-2',
    ]);
  });
});
