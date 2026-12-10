import { pageHead } from './head';

const head = pageHead({
  site: 'https://example.test',
  path: '/docs/concepts/',
  title: 'Concepts: sandwright',
  description: 'The words "brief" & run.',
  jsonLd: [{ '@type': 'TechArticle', headline: '</script>' }],
});

describe('pageHead', () => {
  it('sets title, description and an absolute canonical', () => {
    expect(head).toContain('<title>Concepts: sandwright</title>');
    expect(head).toContain('content="The words &quot;brief&quot; &amp; run."');
    expect(head).toContain('<link rel="canonical" href="https://example.test/docs/concepts/">');
  });

  it('carries Open Graph and Twitter tags with the share image', () => {
    expect(head).toContain('property="og:image" content="https://example.test/brand/og-image.png"');
    expect(head).toContain('name="twitter:card" content="summary_large_image"');
  });

  it('embeds JSON-LD that cannot close the script early', () => {
    expect(head).toContain('application/ld+json');
    expect(head).not.toContain('"</script>"');
  });

  it('sets the theme before paint', () => {
    expect(head).toContain('localStorage.getItem(');
  });
});
