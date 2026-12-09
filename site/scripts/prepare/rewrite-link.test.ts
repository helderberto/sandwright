import { rewriteLink } from './rewrite-link.ts';

describe('rewriteLink', () => {
  it('turns a sibling page into a site path and keeps the anchor', () => {
    expect(rewriteLink('./dashboard.md#on-your-phone', 'tasks.md')).toBe(
      '/docs/dashboard/#on-your-phone',
    );
  });

  it('resolves a link from a decision record to a guide', () => {
    expect(rewriteLink('../architecture.md', 'adr/0001-x.md')).toBe('/docs/architecture/');
  });

  it('points the index at the docs root', () => {
    expect(rewriteLink('./index.md', 'tasks.md')).toBe('/docs/');
  });

  it('sends files outside docs to the repository', () => {
    expect(rewriteLink('../README.md#quick-start', 'index.md')).toBe(
      'https://github.com/helderberto/sandwright/blob/main/README.md#quick-start',
    );
  });

  it('leaves absolute links and anchors alone', () => {
    expect(rewriteLink('https://example.com', 'index.md')).toBe('https://example.com');
    expect(rewriteLink('#top', 'index.md')).toBe('#top');
  });

  it('serves doc assets from the docs folder', () => {
    expect(rewriteLink('./assets/screenshots/a.png', 'index.md')).toBe(
      '/docs/assets/screenshots/a.png',
    );
  });
});
