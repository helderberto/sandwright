import { type HeadingRef } from './render-markdown.ts';
import { pageUrl } from './rewrite-link.ts';

export interface SearchEntry {
  readonly title: string;
  readonly hint: string;
  readonly url: string;
  readonly group: 'Docs' | 'Commands';
}

export interface IndexedPage {
  readonly page: string;
  readonly title: string;
  readonly markdown: string;
  readonly headings: readonly HeadingRef[];
}

const COMMAND_ROW = /^\|\s*`(sandwright [^`]+)`\s*\|\s*(.+?)\s*\|$/;

const plain = (text: string): string =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .trim();

const commandsOf = ({ page, markdown }: IndexedPage): readonly SearchEntry[] =>
  markdown.split('\n').flatMap((line) => {
    const [, command, about] = COMMAND_ROW.exec(line) ?? [];
    return command === undefined || about === undefined
      ? []
      : [{ title: command, hint: plain(about), url: pageUrl(page), group: 'Commands' as const }];
  });

export const buildSearchIndex = (pages: readonly IndexedPage[]): readonly SearchEntry[] => [
  ...pages
    .filter(({ page }) => page !== 'index')
    .flatMap((entry) => [
      { title: entry.title, hint: 'Page', url: pageUrl(entry.page), group: 'Docs' as const },
      ...entry.headings
        .filter(({ depth }) => depth === 2)
        .map(({ id, text }) => ({
          title: text,
          hint: entry.title,
          url: `${pageUrl(entry.page)}#${id}`,
          group: 'Docs' as const,
        })),
    ]),
  ...pages.filter(({ page }) => page === 'commands-and-runs').flatMap(commandsOf),
];
