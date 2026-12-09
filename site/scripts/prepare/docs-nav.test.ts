import { buildNav } from './docs-nav.ts';

const index = `# Docs

## Guides

| | Page | Read it to |
|---|---|---|
| 1 | [Concepts](./concepts.md) | learn |
| 2 | [Give it tasks](./tasks.md) | write |

## How it's built

- [Architecture](./architecture.md): how.
- [Commands](./commands.md): every script.

## Decisions
`;

describe('buildNav', () => {
  it('reads the guides and the build pages from the index, in order', () => {
    const [guides, built] = buildNav(index, []);
    expect(guides?.links.map((link) => link.page)).toEqual(['concepts', 'tasks']);
    expect(built?.links.map((link) => link.label)).toEqual(['Architecture', 'Commands']);
  });

  it('carries the decisions it is given', () => {
    const groups = buildNav(index, [{ page: 'adr/0002-x', label: 'X' }]);
    expect(groups[2]?.links).toEqual([{ page: 'adr/0002-x', label: 'X' }]);
  });
});
