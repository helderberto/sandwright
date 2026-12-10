import { parseIndex } from './docs-index.ts';

const source = `# Docs

## Guides

| | Page | Read it to |
|---|---|---|
| 1 | [Concepts](./concepts.md) | learn the \`words\` |

## How it's built

- [Architecture](./architecture.md): how a batch runs.
`;

describe('parseIndex', () => {
  it('reads each guide with its blurb as plain text', () => {
    expect(parseIndex(source).guides).toEqual([
      { page: 'concepts', label: 'Concepts', about: 'learn the words' },
    ]);
  });

  it('reads the build pages', () => {
    expect(parseIndex(source).built).toEqual([
      { page: 'architecture', label: 'Architecture', about: 'how a batch runs.' },
    ]);
  });
});
