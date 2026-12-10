import { THEME_SCRIPT } from '@/theme/theme-script';

// Fonts the first screen uses: loaded with the page, so none swaps in late and relayouts it.
const PRELOADED_FONTS = [
  'instrument-sans-400',
  'instrument-sans-500',
  'fraunces-600',
  'jetbrains-mono-400',
  'jetbrains-mono-500',
] as const;

export interface HeadInput {
  readonly site: string;
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly jsonLd: readonly object[];
  readonly image?: string;
}

const escapeAttr = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const safeJson = (value: object): string => JSON.stringify(value).replace(/</g, '\\u003c');

export const pageHead = ({
  site,
  path,
  title,
  description,
  jsonLd,
  image = '/brand/og-image.png',
}: HeadInput): string => {
  const url = site + path;
  const meta = (key: string, value: string): string => {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    return `<meta ${attr}="${key}" content="${escapeAttr(value)}">`;
  };
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    `<title>${escapeAttr(title)}</title>`,
    meta('description', description),
    `<link rel="canonical" href="${escapeAttr(url)}">`,
    meta('og:type', 'website'),
    meta('og:site_name', 'sandwright'),
    meta('og:title', title),
    meta('og:description', description),
    meta('og:url', url),
    meta('og:image', site + image),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:title', title),
    meta('twitter:description', description),
    meta('twitter:image', site + image),
    '<meta name="theme-color" content="#fbf9f3" media="(prefers-color-scheme: light)">',
    '<meta name="theme-color" content="#0f0e0b" media="(prefers-color-scheme: dark)">',
    '<meta name="color-scheme" content="dark light">',
    '<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">',
    '<link rel="icon" href="/brand/favicon.ico" sizes="48x48">',
    '<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">',
    `<script>${THEME_SCRIPT}</script>`,
    ...PRELOADED_FONTS.map(
      (font) =>
        `<link rel="preload" href="/fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>`,
    ),
    ...jsonLd.map((data) => `<script type="application/ld+json">${safeJson(data)}</script>`),
  ].join('\n');
};
