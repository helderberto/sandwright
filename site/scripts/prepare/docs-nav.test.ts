import { buildNav, flatten } from './docs-nav.ts';

const pages = ['faq', 'concepts', 'getting-started', 'ci', 'adr/0001-x', 'index'].map((page) => ({
  page,
  label: page,
}));

describe('buildNav', () => {
  const nav = buildNav(pages);

  it('groups the guides in reading order', () => {
    expect(nav.map(({ heading }) => heading)).toEqual(['Start', 'Reference', 'Decisions']);
    expect(nav[0]?.links.map(({ page }) => page)).toEqual(['getting-started', 'concepts']);
  });

  it('puts pages no group names under Reference, known ones first', () => {
    expect(nav[1]?.links.map(({ page }) => page)).toEqual(['faq', 'ci']);
  });

  it('keeps the index out and decisions last', () => {
    expect(flatten(nav).map(({ page }) => page)).not.toContain('index');
    expect(nav.at(-1)?.links[0]?.page).toBe('adr/0001-x');
  });
});
