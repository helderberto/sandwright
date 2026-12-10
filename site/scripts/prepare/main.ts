import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { buildNav } from './docs-nav.ts';
import { parseIndex } from './docs-index.ts';
import { renderMarkdown } from './render-markdown.ts';
import { llmsFullTxt, llmsTxt, robotsTxt, sitemapXml } from './seo.ts';
import { buildSearchIndex } from './search-index.ts';
import { REPO_URL } from './rewrite-link.ts';
import { isPreview, resolveSiteUrl } from './site-url.ts';

const SITE = resolve(import.meta.dirname, '../..');
const DOCS = resolve(SITE, '../docs');
const PUBLIC = join(SITE, 'public');
const MODULES = join(SITE, 'node_modules');

const BRAND_FILES = [
  'favicon/favicon.svg',
  'favicon/favicon.ico',
  'favicon/favicon-dark.ico',
  'favicon/apple-touch-icon.png',
  'favicon/apple-touch-icon-dark.png',
  'logo/mark.svg',
  'logo/mark-dark.svg',
  'social/og-image.png',
];

const FONT_FILES = [
  ['@fontsource/fraunces/files/fraunces-latin-400-normal.woff2', 'fraunces-400.woff2'],
  ['@fontsource/fraunces/files/fraunces-latin-600-normal.woff2', 'fraunces-600.woff2'],
  [
    '@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff2',
    'instrument-sans-400.woff2',
  ],
  [
    '@fontsource/instrument-sans/files/instrument-sans-latin-500-normal.woff2',
    'instrument-sans-500.woff2',
  ],
  [
    '@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff2',
    'instrument-sans-600.woff2',
  ],
  [
    '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2',
    'jetbrains-mono-400.woff2',
  ],
  [
    '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2',
    'jetbrains-mono-500.woff2',
  ],
] as const;

const SITE_URL = resolveSiteUrl(process.env);
const SUMMARY =
  'sandwright runs Claude Code or Codex on your GitHub issues, several at a time, each in its own sandbox, worktree and branch. Your checks decide what lands.';

const markdownIn = (folder: string): readonly string[] =>
  readdirSync(join(DOCS, folder))
    .filter((file) => file.endsWith('.md'))
    .map((file) => (folder === '' ? file : `${folder}/${file}`).slice(0, -3))
    .toSorted();

const copyFile = (from: string, to: string): void => {
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to);
};

const sources = [...markdownIn(''), ...markdownIn('adr')];
const first = new Map(
  sources.map((page) => [
    page,
    renderMarkdown(readFileSync(join(DOCS, `${page}.md`), 'utf8'), `${page}.md`),
  ]),
);

const missing = (target: string): boolean => !first.has(target) && !target.startsWith('assets/');
const targetOf = (path: string): string => (path === '' ? 'index' : path.replace(/\/$/, ''));

const rendered = new Map(
  [...first].map(([page, content]) => [
    page,
    {
      ...content,
      html: content.html.replace(/href="\/docs\/([^"#]*)/g, (match, path: string) => {
        const target = targetOf(path);
        if (!missing(target)) {
          return match;
        }
        process.stderr.write(`docs: ${page} links to ${target}, which is not on this branch\n`);
        return `href="${REPO_URL}/blob/main/docs/${target}.md`;
      }),
    },
  ]),
);

const nav = buildNav([...rendered].map(([page, { title }]) => ({ page, label: title })));

rmSync(join(PUBLIC, 'docs'), { recursive: true, force: true });
rmSync(join(SITE, 'docs'), { recursive: true, force: true });
const SHELL =
  '<!doctype html>\n<html lang="en">\n<head><!--head--></head>\n<body><!--app--></body>\n</html>\n';
const write = (path: string, content: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};
write(join(SITE, 'index.html'), SHELL);
write(join(SITE, '404.html'), SHELL);
rendered.forEach((_, page) => {
  write(join(SITE, 'docs', page === 'index' ? '' : page, 'index.html'), SHELL);
  write(join(PUBLIC, 'docs', `${page}.md`), readFileSync(join(DOCS, `${page}.md`), 'utf8'));
});

const pageList = [...rendered].map(([page, content]) => ({
  page,
  ...content,
  markdown: readFileSync(join(DOCS, `${page}.md`), 'utf8'),
}));
write(
  join(SITE, '.generated/docs.json'),
  JSON.stringify({
    pages: pageList,
    nav,
    index: parseIndex(readFileSync(join(DOCS, 'index.md'), 'utf8')),
  }),
);
write(join(PUBLIC, 'search.json'), JSON.stringify(buildSearchIndex(pageList)));

const images = new Set(
  [...rendered.values()].flatMap(({ html }) =>
    [...html.matchAll(/src="\/docs\/(assets\/[^"]+)"/g)].map((match) => match[1] ?? ''),
  ),
);
images.forEach((image) => copyFile(join(DOCS, image), join(PUBLIC, 'docs', image)));

BRAND_FILES.forEach((file) =>
  copyFile(join(DOCS, 'assets', file), join(PUBLIC, 'brand', file.split('/').pop() ?? file)),
);
FONT_FILES.forEach(([from, to]) => copyFile(join(MODULES, from), join(PUBLIC, 'fonts', to)));

const mermaid = join(MODULES, 'mermaid/dist');
copyFile(join(mermaid, 'mermaid.esm.min.mjs'), join(PUBLIC, 'docs/_mermaid/mermaid.esm.min.mjs'));
cpSync(
  join(mermaid, 'chunks/mermaid.esm.min'),
  join(PUBLIC, 'docs/_mermaid/chunks/mermaid.esm.min'),
  {
    recursive: true,
  },
);

const pages = [...rendered.keys()];
write(join(PUBLIC, 'llms-full.txt'), llmsFullTxt({ summary: SUMMARY, pages: pageList }));
writeFileSync(join(PUBLIC, 'sitemap.xml'), sitemapXml({ site: SITE_URL, pages }));
writeFileSync(
  join(PUBLIC, 'robots.txt'),
  robotsTxt(SITE_URL, { indexable: !isPreview(process.env) }),
);
writeFileSync(
  join(PUBLIC, 'llms.txt'),
  llmsTxt({
    site: SITE_URL,
    summary: SUMMARY,
    pages: [...rendered].map(([page, { title, summary }]) => ({ page, title, summary })),
  }),
);

process.stdout.write(`docs: ${rendered.size} pages\n`);
