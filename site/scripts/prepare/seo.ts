import { pageUrl } from './rewrite-link.ts';

export interface DocsEntry {
  readonly page: string;
  readonly title: string;
  readonly summary: string;
}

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

export const robotsTxt = (site: string): string =>
  `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`;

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
      `- [${page === 'index' ? 'Documentation' : oneLine(title)}](${site}${pageUrl(page)}): ${oneLine(about)}`,
  );
  return `# sandwright\n\n> ${summary}\n\n## Docs\n\n${links.join('\n')}\n`;
};
