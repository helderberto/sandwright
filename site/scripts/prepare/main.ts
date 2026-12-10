import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { buildNav } from './docs-nav.ts';
import { docsPage } from './docs-page.ts';
import { renderMarkdown } from './render-markdown.ts';
import { llmsTxt, robotsTxt, sitemapXml } from './seo.ts';
import { REPO_URL } from './rewrite-link.ts';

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

// The domain is the owner's to pick: set SITE_URL at build time to the real one.
const SITE_URL = (process.env.SITE_URL ?? 'https://sandwright.dev').replace(/\/$/, '');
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

const nav = buildNav(
  readFileSync(join(DOCS, 'index.md'), 'utf8'),
  sources
    .filter((page) => page.startsWith('adr/'))
    .map((page) => ({ page, label: rendered.get(page)?.title ?? page })),
);

rmSync(join(PUBLIC, 'docs'), { recursive: true, force: true });
rendered.forEach(({ html, title, summary }, page) => {
  const out = join(PUBLIC, 'docs', page === 'index' ? '' : page, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, docsPage({ page, title, summary, body: html, nav }));
});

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
writeFileSync(join(PUBLIC, 'sitemap.xml'), sitemapXml({ site: SITE_URL, pages }));
writeFileSync(join(PUBLIC, 'robots.txt'), robotsTxt(SITE_URL));
writeFileSync(
  join(PUBLIC, 'llms.txt'),
  llmsTxt({
    site: SITE_URL,
    summary: SUMMARY,
    pages: [...rendered].map(([page, { title, summary }]) => ({ page, title, summary })),
  }),
);

process.stdout.write(`docs: ${rendered.size} pages\n`);
