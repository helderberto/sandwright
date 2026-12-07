import { parseBudget } from './parse-budget.ts';

describe('parseBudget', () => {
  it.each(['flag', 'project', 'machine'])('reads a budget set in %s', (source) => {
    expect(parseBudget({ ms: 7_200_000, source, extra: 1 })).toEqual({ ms: 7_200_000, source });
  });

  it.each([
    ['missing, as before it was kept', undefined],
    ['malformed', { ms: '2h', source: 'project' }],
    ['not finite', { ms: Infinity, source: 'project' }],
    ['from an unknown source', { ms: 1, source: 'env' }],
  ])("reads a budget that's %s as none", (_, value) => {
    expect(parseBudget(value)).toBeNull();
  });
});
