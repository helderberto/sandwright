import { buildSearchIndex } from './search-index.ts';

const pages = [
  {
    page: 'commands-and-runs',
    title: 'Commands and runs',
    markdown: '| `sandwright stop <run-id>` | Stop one run, keep its `branch` |\n',
    headings: [{ id: 'every-command', text: 'Every command', depth: 2 }],
  },
  { page: 'index', title: 'Docs', markdown: '', headings: [] },
];

describe('buildSearchIndex', () => {
  const entries = buildSearchIndex(pages);

  it('lists each page and its h2 sections', () => {
    expect(entries).toContainEqual({
      title: 'Every command',
      hint: 'Commands and runs',
      url: '/docs/commands-and-runs/#every-command',
      group: 'Docs',
    });
  });

  it('lists each command with what it does', () => {
    expect(entries).toContainEqual({
      title: 'sandwright stop <run-id>',
      hint: 'Stop one run, keep its branch',
      url: '/docs/commands-and-runs/',
      group: 'Commands',
    });
  });

  it('skips the docs index', () => {
    expect(entries.some(({ title }) => title === 'Docs')).toBe(false);
  });
});
