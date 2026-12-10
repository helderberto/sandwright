import { type NavGroup, type NavLink } from './docs-nav.ts';
import { REPO_URL, pageUrl } from './rewrite-link.ts';

export interface DocsPageInput {
  readonly page: string;
  readonly title: string;
  readonly summary: string;
  readonly body: string;
  readonly nav: readonly NavGroup[];
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const navLink = (link: NavLink, current: string): string => {
  const active = link.page === current ? ' aria-current="page"' : '';
  return `<li><a href="${pageUrl(link.page)}"${active}>${escapeHtml(link.label)}</a></li>`;
};

const navGroup = (group: NavGroup, current: string): string =>
  group.links.length === 0
    ? ''
    : `<h2>${escapeHtml(group.heading)}</h2><ul>${group.links.map((link) => navLink(link, current)).join('')}</ul>`;

export const docsPage = ({ page, title, summary, body, nav }: DocsPageInput): string => {
  const heading = page === 'index' ? 'Documentation' : title;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(heading)}: sandwright docs</title>
<meta name="description" content="${escapeHtml(summary.slice(0, 200))}">
<meta name="theme-color" content="#fbf9f3">
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/brand/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
<link rel="preload" href="/fonts/instrument-sans-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts.css">
<link rel="stylesheet" href="/docs.css">
</head>
<body>
<header class="bar">
  <a class="skip" href="#content">Skip to content</a>
  <a class="logo" href="/"><img src="/brand/mark.svg" alt="" width="28" height="28"><span>sandwright</span></a>
  <nav aria-label="Site"><a href="/docs/" aria-current="page">Docs</a><a href="${REPO_URL}">GitHub</a></nav>
</header>
<div class="layout">
  <nav class="side" aria-label="Docs">${nav.map((group) => navGroup(group, page)).join('')}</nav>
  <main id="content" class="prose">
${body}
  </main>
</div>
<footer class="foot"><span>sandwright is MIT licensed.</span><a href="${REPO_URL}/blob/main/docs/${page}.md">Edit this page on GitHub</a></footer>
<script type="module" src="/docs.js"></script>
</body>
</html>
`;
};
