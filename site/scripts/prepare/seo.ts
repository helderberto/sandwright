import { pageUrl } from './rewrite-link.ts';

export interface DocsEntry {
  readonly page: string;
  readonly title: string;
  readonly summary: string;
}

export const markdownUrl = (page: string): string =>
  page === 'index' ? '/docs/index.md' : `/docs/${page}.md`;

const escapeXml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

export const sitemapXml = ({
  site,
  pages,
}: {
  readonly site: string;
  readonly pages: readonly string[];
}): string => {
  const urls = ['/', ...pages.map(pageUrl)].map(
    (path) => `  <url><loc>${escapeXml(site + path)}</loc></url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
};

export const robotsTxt = (site: string, { indexable = true } = {}): string =>
  indexable
    ? `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n';

export const llmsTxt = ({
  site,
  summary,
  pages,
}: {
  readonly site: string;
  readonly summary: string;
  readonly pages: readonly DocsEntry[];
}): string => {
  const links = pages.map(
    ({ page, title, summary: about }) =>
      `- [${page === 'index' ? 'Documentation' : oneLine(title)}](${site}${markdownUrl(page)}): ${oneLine(about)}`,
  );
  return `# sandwright\n\n> ${summary}\n\n## Docs\n\n${links.join('\n')}\n`;
};

export const llmsFullTxt = ({
  summary,
  pages,
}: {
  readonly summary: string;
  readonly pages: readonly { readonly page: string; readonly markdown: string }[];
}): string =>
  `# sandwright\n\n> ${summary}\n\n${pages
    .filter(({ page }) => !page.startsWith('adr/'))
    .map(({ page, markdown }) => `<!-- docs/${page}.md -->\n\n${markdown.trim()}`)
    .join('\n\n---\n\n')}\n`;
