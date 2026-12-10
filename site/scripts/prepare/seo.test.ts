import { llmsFullTxt, llmsTxt, robotsTxt, sitemapXml } from './seo.ts';

const SITE = 'https://example.test';

describe('sitemapXml', () => {
  const xml = sitemapXml({ site: SITE, pages: ['index', 'concepts', 'adr/0001-x'] });

  it('lists the home page and every docs page with absolute URLs', () => {
    expect(xml).toContain('<loc>https://example.test/</loc>');
    expect(xml).toContain('<loc>https://example.test/docs/</loc>');
    expect(xml).toContain('<loc>https://example.test/docs/concepts/</loc>');
    expect(xml).toContain('<loc>https://example.test/docs/adr/0001-x/</loc>');
  });

  it('is an XML urlset', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
  });
});

describe('robotsTxt', () => {
  it('allows everything and points at the sitemap', () => {
    expect(robotsTxt(SITE)).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://example.test/sitemap.xml\n',
    );
  });
});

describe('robotsTxt on a preview', () => {
  it('disallows everything', () => {
    expect(robotsTxt(SITE, { indexable: false })).toBe('User-agent: *\nDisallow: /\n');
  });
});

describe('llmsTxt', () => {
  const text = llmsTxt({
    site: SITE,
    summary: 'Runs agents in sandboxes.',
    pages: [
      { page: 'index', title: 'sandwright docs', summary: 'Start here.' },
      { page: 'concepts', title: 'Concepts', summary: 'The words, brief and run.' },
    ],
  });

  it('opens with an H1 and a quoted summary', () => {
    expect(text.startsWith('# sandwright\n\n> Runs agents in sandboxes.\n')).toBe(true);
  });

  it('links each docs page with its summary', () => {
    expect(text).toContain('- [Concepts](https://example.test/docs/concepts.md): The words');
    expect(text).toContain('- [Documentation](https://example.test/docs/index.md): Start here.');
  });
});

describe('llmsFullTxt', () => {
  const text = llmsFullTxt({
    summary: 'Runs agents.',
    pages: [
      { page: 'concepts', markdown: '# Concepts\n' },
      { page: 'adr/0001-x', markdown: '# ADR\n' },
    ],
  });

  it('joins every guide and leaves the decisions out', () => {
    expect(text).toContain('<!-- docs/concepts.md -->\n\n# Concepts');
    expect(text).not.toContain('# ADR');
  });
});
